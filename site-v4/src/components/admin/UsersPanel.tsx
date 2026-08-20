/* 账号管理：仅 owner 可增删改，admin 进来只看得到自己
 * 不复用 AdminDataTable——它的排序/批量删除走 manage API，而 users 走独立的
 * /api/users（有权限校验与脱敏），且账号数量少，不需要拖拽和分页。 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { usersApi, authApi, type AdminUser } from '@/lib/admin';

const fmt = (s?: string) => (s ? new Date(s).toLocaleString('zh-CN', { hour12: false }) : '—');

export function UsersPanel({ me }: { me: AdminUser }) {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const d = await usersApi({ op: 'list' });
      setItems(d.items || []);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const isOwner = me.role === 'owner';

  /* 新建账号 */
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ email: '', name: '', role: 'admin', password: '' });
  const add = async () => {
    setBusy(true);
    try {
      await usersApi({ op: 'add', ...draft });
      toast.success('账号已创建');
      setAddOpen(false);
      setDraft({ email: '', name: '', role: 'admin', password: '' });
      refresh();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  /* 改姓名：owner 可改任何人，其他人只能改自己 */
  const [nameTarget, setNameTarget] = useState<AdminUser | null>(null);
  const [newName, setNewName] = useState('');
  const saveName = async () => {
    if (!nameTarget) return;
    setBusy(true);
    try {
      await usersApi({ op: 'update', key: nameTarget.key, name: newName });
      toast.success('姓名已更新');
      setNameTarget(null);
      refresh();
      /* 改的是自己时，侧边栏显示的名字要跟着变 */
      if (nameTarget.key === me.key) location.reload();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const openRename = (u: AdminUser) => { setNameTarget(u); setNewName(u.name); };

  /* 重置他人密码 */
  const [pwTarget, setPwTarget] = useState<AdminUser | null>(null);
  const [newPw, setNewPw] = useState('');
  const resetPw = async () => {
    if (!pwTarget) return;
    setBusy(true);
    try {
      await usersApi({ op: 'resetPassword', key: pwTarget.key, password: newPw });
      toast.success(`已重置 ${pwTarget.email} 的密码`);
      setPwTarget(null);
      setNewPw('');
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  /* 改自己的密码 */
  const [selfOpen, setSelfOpen] = useState(false);
  const [selfPw, setSelfPw] = useState({ oldPassword: '', newPassword: '' });
  const changeSelf = async () => {
    setBusy(true);
    try {
      await authApi({ op: 'changePassword', ...selfPw });
      toast.success('密码已修改');
      setSelfOpen(false);
      setSelfPw({ oldPassword: '', newPassword: '' });
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const [delTarget, setDelTarget] = useState<AdminUser | null>(null);
  const del = async () => {
    if (!delTarget) return;
    try {
      await usersApi({ op: 'del', key: delTarget.key });
      toast.success('账号已删除');
      refresh();
    } catch (e) { toast.error((e as Error).message); } finally { setDelTarget(null); }
  };

  const toggleDisabled = async (u: AdminUser) => {
    try {
      await usersApi({ op: 'update', key: u.key, disabled: !u.disabled });
      refresh();
    } catch (e) { toast.error((e as Error).message); }
  };

  const setRole = async (u: AdminUser, role: string) => {
    try {
      await usersApi({ op: 'update', key: u.key, role });
      refresh();
    } catch (e) { toast.error((e as Error).message); }
  };

  if (loading) return <div className="text-muted-foreground p-4 text-sm">加载中…</div>;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          {isOwner ? 'owner 可管理全部账号；admin 只能管理内容。' : '如需新增账号，请联系 owner。'}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm"
                  onClick={() => { const self = items.find((u) => u.key === me.key); if (self) openRename(self); }}>
            <Pencil className="mr-1 size-4" />修改我的姓名
          </Button>
          <Button variant="outline" size="sm" onClick={() => setSelfOpen(true)}>
            <KeyRound className="mr-1 size-4" />修改我的密码
          </Button>
          {isOwner && (
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="mr-1 size-4" />新建账号
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>邮箱</TableHead>
              <TableHead>姓名</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>最后登录</TableHead>
              {isOwner && <TableHead className="text-right">操作</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((u) => (
              <TableRow key={u.key} className={u.disabled ? 'opacity-50' : undefined}>
                <TableCell className="font-medium">
                  {u.email}
                  {u.key === me.key && <Badge variant="outline" className="ml-2">我</Badge>}
                </TableCell>
                <TableCell>{u.name}</TableCell>
                <TableCell>
                  {isOwner && u.key !== me.key ? (
                    <Select value={u.role} onValueChange={(v) => setRole(u, v)}>
                      <SelectTrigger className="h-8 w-28"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="owner">owner</SelectItem>
                        <SelectItem value="admin">admin</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant={u.role === 'owner' ? 'default' : 'secondary'}>
                      {u.role === 'owner' && <ShieldCheck className="mr-1 size-3" />}
                      {u.role}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {u.disabled ? <Badge variant="destructive">已停用</Badge> : <Badge variant="outline">正常</Badge>}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{fmt(u.lastLogin)}</TableCell>
                {isOwner && (
                  <TableCell className="space-x-2 text-right">
                    <Button variant="ghost" size="sm" onClick={() => openRename(u)}>改名</Button>
                    <Button variant="ghost" size="sm" onClick={() => setPwTarget(u)}>重置密码</Button>
                    {u.key !== me.key && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => toggleDisabled(u)}>
                          {u.disabled ? '启用' : '停用'}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive"
                                onClick={() => setDelTarget(u)}>删除</Button>
                      </>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 新建 */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>新建账号</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>邮箱</Label>
              <Input type="email" value={draft.email}
                     onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>姓名</Label>
              <Input value={draft.name} placeholder="留空则用邮箱前缀"
                     onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>角色</Label>
              <Select value={draft.role} onValueChange={(v) => setDraft({ ...draft, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">admin — 只管理内容</SelectItem>
                  <SelectItem value="owner">owner — 可管理账号</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>初始密码</Label>
              <Input type="password" autoComplete="new-password" value={draft.password}
                     onChange={(e) => setDraft({ ...draft, password: e.target.value })} />
              <p className="text-muted-foreground text-xs">至少 10 位，不能全是数字</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={add} disabled={busy}>创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 改姓名 */}
      <Dialog open={!!nameTarget} onOpenChange={(o) => !o && setNameTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>修改姓名 — {nameTarget?.email}</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>姓名</Label>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)}
                   onKeyDown={(e) => e.key === 'Enter' && saveName()} />
            <p className="text-muted-foreground text-xs">显示在后台侧边栏，不影响登录（登录用邮箱）</p>
          </div>
          <DialogFooter>
            <Button onClick={saveName} disabled={busy}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 重置他人密码 */}
      <Dialog open={!!pwTarget} onOpenChange={(o) => !o && setPwTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>重置密码 — {pwTarget?.email}</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>新密码</Label>
            <Input type="password" autoComplete="new-password" value={newPw}
                   onChange={(e) => setNewPw(e.target.value)} />
            <p className="text-muted-foreground text-xs">
              至少 10 位。对方已登录的会话不会立即失效。
            </p>
          </div>
          <DialogFooter>
            <Button onClick={resetPw} disabled={busy}>确认重置</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 改自己的密码 */}
      <Dialog open={selfOpen} onOpenChange={setSelfOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>修改我的密码</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>当前密码</Label>
              <Input type="password" autoComplete="current-password" value={selfPw.oldPassword}
                     onChange={(e) => setSelfPw({ ...selfPw, oldPassword: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>新密码</Label>
              <Input type="password" autoComplete="new-password" value={selfPw.newPassword}
                     onChange={(e) => setSelfPw({ ...selfPw, newPassword: e.target.value })} />
              <p className="text-muted-foreground text-xs">至少 10 位，不能全是数字</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={changeSelf} disabled={busy}>确认修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!delTarget} onOpenChange={(o) => !o && setDelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除账号？</AlertDialogTitle>
            <AlertDialogDescription>
              将删除 {delTarget?.email}，该操作不可恢复。若只是暂时停止其访问，用「停用」更稳妥。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={del}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
