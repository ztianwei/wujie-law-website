/* 后台认证：多账号 + 密码登录 + 签名 cookie 会话
 *
 * 设计要点：
 *  - 密码用 Node 内置 scrypt 加盐哈希，不引第三方依赖；校验走 timingSafeEqual 防时序侧信道
 *  - 会话是 HMAC 签名的无状态 token，放 HttpOnly cookie，前端 JS 读不到，
 *    取代原先「localStorage 存明文密码 + 每个请求带上」的做法
 *  - 签名密钥优先取环境变量 AUTH_SECRET；没有则在数据目录自动生成并持久化，
 *    避免忘记配置时退化成可伪造的固定密钥
 *  - ADMIN_PASS 保留为「运维令牌」：备份/迁移脚本仍用它调 manage API，
 *    但不再是人的登录方式
 *
 * 邮箱验证码登录尚未接通（缺发信通道），相关接口已预留形态，见 api/auth。 */
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { readCol, writeCol, type UserEntry } from './storage';

const COOKIE = 'wj_session';
const SESSION_DAYS = 7;
const SCRYPT_N = 16384;
const KEYLEN = 32;

/* ---------- 密码 ---------- */

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const dk = scryptSync(pw, salt, KEYLEN, { N: SCRYPT_N });
  return `scrypt$${SCRYPT_N}$${salt.toString('base64')}$${dk.toString('base64')}`;
}

export function verifyPassword(pw: string, stored: string | undefined) {
  if (!stored) return false;
  const [alg, n, saltB64, hashB64] = stored.split('$');
  if (alg !== 'scrypt' || !saltB64 || !hashB64) return false;
  try {
    const expect = Buffer.from(hashB64, 'base64');
    const dk = scryptSync(pw, Buffer.from(saltB64, 'base64'), expect.length, { N: Number(n) });
    return dk.length === expect.length && timingSafeEqual(dk, expect);
  } catch {
    return false;
  }
}

/* 密码强度：够用即可，不做花式规则（长度是最有效的因素） */
export function checkPasswordStrength(pw: string): string | null {
  if (pw.length < 10) return '密码至少 10 位';
  if (/^\d+$/.test(pw)) return '密码不能全是数字';
  return null;
}

/* ---------- 会话签名密钥 ---------- */

let cachedSecret: string | null = null;

async function getSecret() {
  if (cachedSecret) return cachedSecret;
  if (process.env.AUTH_SECRET) return (cachedSecret = process.env.AUTH_SECRET);
  /* 未配置时在数据目录生成一份并复用，保证重启后会话不失效、且不同部署互不通用 */
  const p = path.join(process.env.DATA_DIR || '/var/www/wujie-data', '.auth-secret');
  try {
    cachedSecret = (await fs.readFile(p, 'utf8')).trim();
    if (cachedSecret) return cachedSecret;
  } catch {
    /* 首次运行，下面生成 */
  }
  const s = randomBytes(32).toString('base64');
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, s, { mode: 0o600 });
  return (cachedSecret = s);
}

/* ---------- 会话 token ---------- */

export async function signToken(uid: string, days = SESSION_DAYS) {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + days * 864e5 }))
    .toString('base64url');
  const sig = createHmac('sha256', await getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function verifyToken(token: string | undefined) {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expect = createHmac('sha256', await getSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { uid: string; exp: number };
    return d.exp > Date.now() ? d : null;
  } catch {
    return null;
  }
}

/* ---------- 用户 ---------- */

export const normEmail = (e: unknown) => String(e ?? '').trim().toLowerCase();

export async function findUserByEmail(email: string) {
  const users = await readCol<UserEntry>('users');
  return users.find((u) => u.email === normEmail(email)) || null;
}

export async function findUserById(uid: string) {
  const users = await readCol<UserEntry>('users');
  return users.find((u) => u.key === uid) || null;
}

/* 对外返回的用户对象一律剥掉密码哈希 */
export function publicUser(u: UserEntry) {
  const { pwd, ...rest } = u;
  void pwd;
  return rest;
}

export async function touchLastLogin(uid: string) {
  const users = await readCol<UserEntry>('users');
  const u = users.find((x) => x.key === uid);
  if (!u) return;
  u.lastLogin = new Date().toISOString();
  await writeCol('users', users);
}

/* ---------- 请求侧 ---------- */

/* 从 cookie 解析当前登录用户；未登录或账号已停用返回 null */
export async function currentUser(req: { cookies: { get(n: string): { value: string } | undefined } }) {
  const d = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (!d) return null;
  const u = await findUserById(d.uid);
  return u && !u.disabled ? u : null;
}

export const SESSION_COOKIE = COOKIE;

/* Secure 只在 https 下加：备案前站点还是 http，加了浏览器会直接丢弃 cookie */
export function sessionCookieOptions(secure: boolean, maxAgeDays = SESSION_DAYS) {
  return {
    name: COOKIE,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure,
    maxAge: maxAgeDays * 86400,
  };
}

/* ---------- 登录失败限流 ---------- */

/* 单进程内存计数即可（standalone 单实例）；重启后清零可接受 */
const fails = new Map<string, { n: number; until: number }>();
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60_000;

export function loginLocked(key: string) {
  const f = fails.get(key);
  if (!f) return 0;
  if (f.until > Date.now() && f.n >= MAX_FAILS) return Math.ceil((f.until - Date.now()) / 60_000);
  if (f.until <= Date.now()) fails.delete(key);
  return 0;
}

export function noteLoginFail(key: string) {
  const f = fails.get(key) || { n: 0, until: 0 };
  f.n += 1;
  f.until = Date.now() + LOCK_MS;
  fails.set(key, f);
}

export function clearLoginFails(key: string) {
  fails.delete(key);
}
