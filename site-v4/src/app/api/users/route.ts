/* 账号管理：列表 / 添加 / 改资料 / 停用 / 删除 / 重置密码
 *
 * 权限：只有 owner 能增删改其他账号；admin 只能看自己的信息（改密码走 /api/auth）。
 * 所有返回一律经 publicUser 剥掉密码哈希——users 集合永远不通过公开 GET 或
 * manage 的通用 CRUD 暴露。 */
import { NextRequest, NextResponse } from 'next/server';
import { currentUser, publicUser, hashPassword, checkPasswordStrength, normEmail } from '@/lib/auth';
import { readCol, writeCol, type UserEntry } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  const me = await currentUser(req);
  if (!me) return json({ error: '未登录' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: '请求体必须是 JSON' }, 400);
  }
  const op = String(body.op || 'list');
  /* 同 manage：初始密码未改前不能做账号管理（改密码走 /api/auth） */
  if (me.mustChangePwd) return json({ error: '请先修改初始密码' }, 403);
  const users = await readCol<UserEntry>('users');

  if (op === 'list') {
    /* 非 owner 只能看到自己 */
    const visible = me.role === 'owner' ? users : users.filter((u) => u.key === me.key);
    return json({ ok: true, items: visible.map(publicUser) });
  }

  if (op === 'add') {
    if (me.role !== 'owner') return json({ error: '只有 owner 可以管理账号' }, 403);
    const email = normEmail(body.email);
    if (!email.includes('@')) return json({ error: '邮箱格式不正确' }, 400);
    if (users.some((u) => u.email === email)) return json({ error: '该邮箱已存在' }, 409);
    const password = String(body.password ?? '');
    const bad = checkPasswordStrength(password);
    if (bad) return json({ error: bad }, 400);

    const entry: UserEntry = {
      key: String(Date.now()),
      email,
      name: String(body.name ?? '').trim() || email.split('@')[0],
      role: body.role === 'owner' ? 'owner' : 'admin',
      pwd: hashPassword(password),
      /* 由 owner 设定的初始密码，本人首次登录后必须修改 */
      mustChangePwd: true,
      createdAt: new Date().toISOString(),
    };
    await writeCol('users', [...users, entry]);
    return json({ ok: true, user: publicUser(entry) });
  }

  const target = users.find((u) => u.key === String(body.key ?? ''));
  if (!target) return json({ error: '账号不存在' }, 404);

  /* owner 之间互不干涉，也不能自伤：保证任何时候都至少留有一个可用 owner */
  const otherActiveOwners = users.filter(
    (u) => u.role === 'owner' && !u.disabled && u.key !== target.key
  ).length;

  if (op === 'update') {
    /* 姓名是自己的显示名，本人就能改；角色与停用属于权限操作，仅 owner */
    const isSelf = target.key === me.key;
    const privileged = 'role' in body || 'disabled' in body;
    if (me.role !== 'owner' && (privileged || !isSelf)) {
      return json({ error: '只能修改自己的姓名' }, 403);
    }
    if ('name' in body) {
      const name = String(body.name ?? '').trim();
      if (!name) return json({ error: '姓名不能为空' }, 400);
      target.name = name;
    }
    if ('role' in body) {
      const role = body.role === 'owner' ? 'owner' : 'admin';
      if (target.role === 'owner' && role === 'admin' && otherActiveOwners === 0) {
        return json({ error: '至少要保留一个 owner' }, 400);
      }
      target.role = role;
    }
    if ('disabled' in body) {
      const disabled = Boolean(body.disabled);
      if (disabled && target.role === 'owner' && otherActiveOwners === 0) {
        return json({ error: '至少要保留一个启用的 owner' }, 400);
      }
      if (disabled && target.key === me.key) return json({ error: '不能停用自己' }, 400);
      target.disabled = disabled;
    }
    await writeCol('users', users);
    return json({ ok: true, user: publicUser(target) });
  }

  if (op === 'resetPassword') {
    /* 重置他人密码不需要旧密码，因此必须限定 owner；
     * 本人改密码走 /api/auth 的 changePassword（要验旧密码） */
    if (me.role !== 'owner') return json({ error: '只有 owner 可以重置密码' }, 403);
    const password = String(body.password ?? '');
    const bad = checkPasswordStrength(password);
    if (bad) return json({ error: bad }, 400);
    target.pwd = hashPassword(password);
    target.mustChangePwd = true;
    await writeCol('users', users);
    /* 提示调用方：被重置者的既有会话不会立即失效（token 是无状态的），
     * 如需强制下线可在下一版加 token 版本号 */
    return json({ ok: true });
  }

  if (op === 'del') {
    if (me.role !== 'owner') return json({ error: '只有 owner 可以删除账号' }, 403);
    if (target.key === me.key) return json({ error: '不能删除自己' }, 400);
    if (target.role === 'owner' && otherActiveOwners === 0) {
      return json({ error: '至少要保留一个 owner' }, 400);
    }
    await writeCol('users', users.filter((u) => u.key !== target.key));
    return json({ ok: true });
  }

  return json({ error: `未知操作: ${op}` }, 400);
}
