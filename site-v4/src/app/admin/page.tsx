'use client';

/* 内容管理后台：密码登录 + sidebar/topbar 标准布局（light/dark） */
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { authApi, LEGACY_PASS_KEY, type AdminUser } from '@/lib/admin';
import { AppSidebar, SECTION_PATH, DEFAULT_SECTION, type Section } from '@/components/app-sidebar';
import VideosPanel from '@/components/admin/VideosPanel';
import ArticlesPanel from '@/components/admin/ArticlesPanel';
import QaPanel from '@/components/admin/QaPanel';
import CasesPanel from '@/components/admin/CasesPanel';
import MediaPanel from '@/components/admin/MediaPanel';
import QuotesPanel from '@/components/admin/QuotesPanel';
import ConsultsPanel from '@/components/admin/ConsultsPanel';
import SectionsPanel from '@/components/admin/SectionsPanel';
import { UsersPanel } from '@/components/admin/UsersPanel';

export default function AdminPage() {
  const [me, setMe] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<Section>(DEFAULT_SECTION);

  /* 会话在 HttpOnly cookie 里，直接问后端当前是谁 */
  useEffect(() => {
    localStorage.removeItem(LEGACY_PASS_KEY);   // 清掉旧版残留的明文密码
    authApi({ op: 'me' })
      .then((d) => setMe(d.user))
      .catch(() => setMe(null))
      .finally(() => setChecking(false));
  }, []);

  const [forcePw, setForcePw] = useState({ oldPassword: '', newPassword: '' });
  const submitForcePw = async () => {
    setBusy(true);
    try {
      await authApi({ op: 'changePassword', ...forcePw });
      const d = await authApi({ op: 'me' });
      setMe(d.user);
      setForcePw({ oldPassword: '', newPassword: '' });
      toast.success('密码已更新');
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const login = async () => {
    if (!email.trim() || !pass) return;
    setBusy(true);
    try {
      const d = await authApi({ op: 'login', email: email.trim(), password: pass });
      setMe(d.user);
      setPass('');
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  if (checking) return null;

  if (!me) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>内容管理</CardTitle>
            <CardDescription>武婕律师网站后台</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && login()}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pass">密码</Label>
                <Input
                  id="pass"
                  type="password"
                  autoComplete="current-password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && login()}
                />
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" onClick={login} disabled={busy}>登录</Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  /* 初始密码/被重置的账号：先改密码，改完才放行后台（后端同样拦截，前端只是引导） */
  if (me.mustChangePwd) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>请设置新密码</CardTitle>
            <CardDescription>
              当前使用的是初始密码，为账号安全请先修改后再使用后台。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="oldpw">当前密码</Label>
                <Input id="oldpw" type="password" autoComplete="current-password"
                       value={forcePw.oldPassword}
                       onChange={(e) => setForcePw({ ...forcePw, oldPassword: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="newpw">新密码</Label>
                <Input id="newpw" type="password" autoComplete="new-password"
                       value={forcePw.newPassword}
                       onChange={(e) => setForcePw({ ...forcePw, newPassword: e.target.value })}
                       onKeyDown={(e) => e.key === 'Enter' && submitForcePw()} />
                <p className="text-muted-foreground text-xs">至少 10 位，不能全是数字</p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" onClick={submitForcePw} disabled={busy}>
              保存并进入后台
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const path = SECTION_PATH[section];

  return (
    <SidebarProvider>
      <AppSidebar active={section} onSectionChange={setSection} user={me} />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">内容管理</BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                {path.slice(0, -1).map((seg) => (
                  <React.Fragment key={seg}>
                    <BreadcrumbItem className="hidden md:block">{seg}</BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden md:block" />
                  </React.Fragment>
                ))}
                <BreadcrumbItem>
                  <BreadcrumbPage>{path[path.length - 1]}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
          {section === 'home' && <SectionsPanel page="home" title="首页" defaultType="tags" />}
          {section === 'sections' && <SectionsPanel page="about" title="业务范围" />}
          {section === 'videos' && <VideosPanel />}
          {section === 'articles' && <ArticlesPanel />}
          {section === 'qa' && <QaPanel />}
          {section === 'practice' && <SectionsPanel page="practice" title="主要业绩 · 顾问客户" />}
          {section === 'cases' && <CasesPanel />}
          {section === 'media' && <MediaPanel />}
          {section === 'quotes' && <QuotesPanel />}
          {section === 'questions' && <ConsultsPanel type="question" />}
          {section === 'users' && <UsersPanel me={me} />}
          {section === 'consults' && <ConsultsPanel type="consult" />}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
