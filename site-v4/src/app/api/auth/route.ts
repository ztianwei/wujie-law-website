/* 后台认证接口：登录 / 登出 / 当前用户 / 改密码
 * 验证码登录（sendCode / verifyCode）已预留形态，待发信通道接通后实现，
 * 届时前端调用方式不变。 */
import { NextRequest, NextResponse } from 'next/server';
import {
  verifyPassword, hashPassword, checkPasswordStrength, signToken,
  findUserByEmail, publicUser, touchLastLogin, currentUser,
  sessionCookieOptions, normEmail,
  loginLocked, noteLoginFail, clearLoginFails,
} from '@/lib/auth';
import { readCol, writeCol, type UserEntry } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/* 反向代理后 req.url 恒为 http，用 X-Forwarded-Proto 判断真实协议 */
const isHttps = (req: NextRequest) =>
  (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim() === 'https';

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体必须是 JSON' }, 400);
  }
  const op = String(body.op || '');

  /* --- 当前登录用户 --- */
  if (op === 'me') {
    const u = await currentUser(req);
    return u ? json({ ok: true, user: publicUser(u) }) : json({ error: '未登录' }, 401);
  }

  /* --- 登出 --- */
  if (op === 'logout') {
    const res = json({ ok: true });
    res.cookies.set({ ...sessionCookieOptions(isHttps(req), 0), value: '' });
    return res;
  }

  /* --- 密码登录 --- */
  if (op === 'login') {
    const email = normEmail(body.email);
    const password = String(body.password ?? '');
    if (!email || !password) return json({ error: '请填写邮箱和密码' }, 400);

    const mins = loginLocked(email);
    if (mins) return json({ error: `尝试过多，请 ${mins} 分钟后再试` }, 429);

    const u = await findUserByEmail(email);
    /* 无论账号是否存在都走一遍校验并返回同样的提示，避免暴露哪些邮箱已注册 */
    const ok = u && !u.disabled && verifyPassword(password, u.pwd);
    if (!ok) {
      noteLoginFail(email);
      return json({ error: '邮箱或密码错误' }, 401);
    }
    clearLoginFails(email);
    await touchLastLogin(u.key);

    const res = json({ ok: true, user: publicUser(u) });
    res.cookies.set({ ...sessionCookieOptions(isHttps(req)), value: await signToken(u.key) });
    return res;
  }

  /* --- 修改自己的密码 --- */
  if (op === 'changePassword') {
    const me = await currentUser(req);
    if (!me) return json({ error: '未登录' }, 401);
    const oldPw = String(body.oldPassword ?? '');
    const newPw = String(body.newPassword ?? '');
    /* 已设密码的账号必须验证旧密码；未设密码的（预留给验证码账号）可直接设置 */
    if (me.pwd && !verifyPassword(oldPw, me.pwd)) return json({ error: '当前密码不正确' }, 401);
    const bad = checkPasswordStrength(newPw);
    if (bad) return json({ error: bad }, 400);

    const users = await readCol<UserEntry>('users');
    const u = users.find((x) => x.key === me.key);
    if (!u) return json({ error: '账号不存在' }, 404);
    u.pwd = hashPassword(newPw);
    delete u.mustChangePwd;
    await writeCol('users', users);
    return json({ ok: true });
  }

  /* --- 初始化：仅当一个账号都还没有时可用，用运维令牌 ADMIN_PASS 创建首批 owner --- */
  if (op === 'seed') {
    const users = await readCol<UserEntry>('users');
    if (users.length) return json({ error: '账号已初始化' }, 409);
    if (!process.env.ADMIN_PASS || body.pass !== process.env.ADMIN_PASS) {
      return json({ error: '运维令牌不正确' }, 401);
    }
    const list = Array.isArray(body.owners) ? body.owners : [];
    if (!list.length) return json({ error: '请提供 owners 列表' }, 400);
    const password = String(body.password ?? '');
    const bad = checkPasswordStrength(password);
    if (bad) return json({ error: bad }, 400);

    const now = new Date().toISOString();
    const created: UserEntry[] = list.map((o: Record<string, unknown>, i: number) => ({
      key: `${Date.now()}${i}`,
      email: normEmail(o.email),
      name: String(o.name ?? '').trim() || normEmail(o.email).split('@')[0],
      role: 'owner',
      /* 每个账号单独算哈希：共用一次 hashPassword 的结果会让盐也相同，
       * 落库后能一眼看出两个账号密码一致 */
      pwd: hashPassword(password),
      /* 初始密码由运维设定，首次登录后必须自行修改 */
      mustChangePwd: true,
      createdAt: now,
    }));
    if (created.some((u) => !u.email.includes('@'))) return json({ error: '邮箱格式不正确' }, 400);
    await writeCol('users', created);
    return json({ ok: true, users: created.map(publicUser) });
  }

  /* --- 邮箱验证码登录：待发信通道接通 --- */
  if (op === 'sendCode' || op === 'verifyCode') {
    return json({ error: '验证码登录尚未开通，请使用密码登录' }, 501);
  }

  return json({ error: `未知操作: ${op}` }, 400);
}

/* GET 用于页面加载时快速判断登录态 */
export async function GET(req: NextRequest) {
  const u = await currentUser(req);
  return u ? json({ ok: true, user: publicUser(u) }) : json({ error: '未登录' }, 401);
}

export async function DELETE(req: NextRequest) {
  const res = json({ ok: true });
  res.cookies.set({ ...sessionCookieOptions(isHttps(req), 0), value: '' });
  return res;
}
