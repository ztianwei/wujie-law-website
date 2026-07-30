'use client';

/* 官方 sidebar-07 NavMain 改编：支持一级条目与可折叠二级子菜单，保留官方类名。
 * 注意：不用 tooltip 属性——当前 shadcn tooltip 组件会硬崩 Chromium 渲染进程。 */
import { ChevronRight } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';

export type NavItem = {
  key?: string;
  title: string;
  icon?: React.ReactNode;
  isActive?: boolean;
  onSelect?: () => void;
  children?: {
    key: string;
    title: string;
    isActive?: boolean;
    onSelect?: () => void;
  }[];
};

export function NavMain({ items }: { items: NavItem[] }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>内容板块</SidebarGroupLabel>
      {/* 新版组件 SidebarMenu 默认 gap-0，补回官方演示的条目间距 */}
      <SidebarMenu className="gap-1">
        {items.map((item) => item.children ? (
          <Collapsible
            key={item.title}
            asChild
            defaultOpen={item.children.some((c) => c.isActive)}
            className="group/collapsible"
          >
            <SidebarMenuItem>
              <CollapsibleTrigger asChild>
                <SidebarMenuButton isActive={item.children.some((c) => c.isActive)}>
                  {item.icon}
                  <span>{item.title}</span>
                  <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  {item.children.map((c) => (
                    <SidebarMenuSubItem key={c.key}>
                      <SidebarMenuSubButton asChild isActive={c.isActive}>
                        <button type="button" className="w-full" onClick={c.onSelect}>
                          <span>{c.title}</span>
                        </button>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </CollapsibleContent>
            </SidebarMenuItem>
          </Collapsible>
        ) : (
          <SidebarMenuItem key={item.key}>
            <SidebarMenuButton isActive={item.isActive} onClick={item.onSelect}>
              {item.icon}
              <span>{item.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
