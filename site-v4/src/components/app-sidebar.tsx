'use client';

/* 官方 sidebar-07 AppSidebar 改编：品牌头 + 三板块导航 + 管理员菜单 */
import * as React from 'react';
import { Scale, Video, FileText, MessageCircleQuestion, Inbox, Briefcase, Newspaper, Quote, UserRound, House, Users} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import type { AdminUser } from '@/lib/admin';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';

export type Section = 'home' | 'sections' | 'practice' | 'videos' | 'articles' | 'qa' | 'cases' | 'media' | 'quotes' | 'questions' | 'consults' | 'users';

export const DEFAULT_SECTION: Section = 'cases';

/* 面包屑路径（二级板块含父级名） */
export const SECTION_PATH: Record<Section, string[]> = {
  home: ['首页'],
  sections: ['业务范围'],
  practice: ['主要业绩', '顾问客户'],
  cases: ['主要业绩', '业绩列表'],
  media: ['采访集锦'],
  articles: ['文章观点'],
  quotes: ['武婕语录'],
  videos: ['法律视界'],
  questions: ['在线问答', '用户提问'],
  qa: ['在线问答', '问题解答'],
  consults: ['咨询预约'],
  users: ['账号管理'],
};

/* 顺序与前台 Header 导航一致；在线问答为二级结构（用户提问/问题解答），收件箱垫底 */
type NavDef =
  | { key: Section; label: string; icon: React.ReactNode }
  | { label: string; icon: React.ReactNode; children: { key: Section; label: string }[] };

const NAV: NavDef[] = [
  { key: 'home', label: '首页', icon: <House /> },
  { key: 'sections', label: '业务范围', icon: <UserRound /> },
  {
    label: '主要业绩',
    icon: <Briefcase />,
    children: [
      { key: 'practice', label: '顾问客户' },
      { key: 'cases', label: '业绩列表' },
    ],
  },
  { key: 'media', label: '采访集锦', icon: <Newspaper /> },
  { key: 'articles', label: '文章观点', icon: <FileText /> },
  { key: 'quotes', label: '武婕语录', icon: <Quote /> },
  { key: 'videos', label: '法律视界', icon: <Video /> },
  {
    label: '在线问答',
    icon: <MessageCircleQuestion />,
    children: [
      { key: 'questions', label: '用户提问' },
      { key: 'qa', label: '问题解答' },
    ],
  },
  { key: 'consults', label: '咨询预约', icon: <Inbox /> },
  /* 账号管理与内容板块无关，放在末尾 */
  { key: 'users', label: '账号管理', icon: <Users /> },
];

export function AppSidebar({
  active,
  onSectionChange,
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  active: Section;
  onSectionChange: (s: Section) => void;
  user?: AdminUser | null;
}) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/" target="_blank" rel="noopener">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Scale className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">武婕律师</span>
                  <span className="truncate text-xs">内容管理</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={NAV.map((s) => 'children' in s ? {
            title: s.label,
            icon: s.icon,
            children: s.children.map((c) => ({
              key: c.key,
              title: c.label,
              isActive: active === c.key,
              onSelect: () => onSectionChange(c.key),
            })),
          } : {
            key: s.key,
            title: s.label,
            icon: s.icon,
            isActive: active === s.key,
            onSelect: () => onSectionChange(s.key),
          })}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
