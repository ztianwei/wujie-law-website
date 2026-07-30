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
import { api, getPass, PASS_KEY } from '@/lib/admin';
import { AppSidebar, SECTION_PATH, DEFAULT_SECTION, type Section } from '@/components/app-sidebar';
import VideosPanel from '@/components/admin/VideosPanel';
import ArticlesPanel from '@/components/admin/ArticlesPanel';
import QaPanel from '@/components/admin/QaPanel';
import CasesPanel from '@/components/admin/CasesPanel';
import MediaPanel from '@/components/admin/MediaPanel';
import QuotesPanel from '@/components/admin/QuotesPanel';
import ConsultsPanel from '@/components/admin/ConsultsPanel';

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<Section>(DEFAULT_SECTION);

  /* 已存密码则自动登录 */
  useEffect(() => {
    if (!getPass()) { setChecking(false); return; }
    api({ op: 'auth' })
      .then(() => setAuthed(true))
      .catch(() => localStorage.removeItem(PASS_KEY))
      .finally(() => setChecking(false));
  }, []);

  const login = async () => {
    if (!pass.trim()) return;
    setBusy(true);
    localStorage.setItem(PASS_KEY, pass.trim());
    try {
      await api({ op: 'auth' });
      setAuthed(true);
    } catch (e) {
      localStorage.removeItem(PASS_KEY);
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  if (checking) return null;

  if (!authed) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>内容管理</CardTitle>
            <CardDescription>武婕律师网站后台</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2">
              <Label htmlFor="pass">管理密码</Label>
              <Input
                id="pass"
                type="password"
                autoComplete="current-password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && login()}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" onClick={login} disabled={busy}>登录</Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const path = SECTION_PATH[section];

  return (
    <SidebarProvider>
      <AppSidebar active={section} onSectionChange={setSection} />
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
          {section === 'videos' && <VideosPanel />}
          {section === 'articles' && <ArticlesPanel />}
          {section === 'qa' && <QaPanel />}
          {section === 'cases' && <CasesPanel />}
          {section === 'media' && <MediaPanel />}
          {section === 'quotes' && <QuotesPanel />}
          {section === 'questions' && <ConsultsPanel type="question" />}
          {section === 'consults' && <ConsultsPanel type="consult" />}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
