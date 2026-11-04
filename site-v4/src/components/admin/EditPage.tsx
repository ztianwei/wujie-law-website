'use client';

/* 后台各板块「新增 / 编辑」统一用的二级页面外壳（替代原来的弹窗）：
 * 顶部返回 + 标题 + 操作区，底部再放一组取消 / 保存，长表单滚到底也能直接保存。
 * 用页面而非弹窗：不会因 Esc / 点到遮罩丢掉改了一半的内容，三栏表单也有完整宽度。 */
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function EditPage({ title, onCancel, onSave, busy, saveLabel = '保存', extra, children }: {
  title: string;
  onCancel: () => void;
  onSave: () => void;
  busy?: boolean;
  saveLabel?: string;
  /* 顶部操作区额外按钮（如文章的「预览」） */
  extra?: ReactNode;
  children: ReactNode;
}) {
  const busyLabel = saveLabel === '保存' ? '保存中…' : `${saveLabel}中…`;
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          <ArrowLeft data-icon="inline-start" /> 返回列表
        </Button>
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="ml-auto flex items-center gap-2">
          {extra}
          <Button variant="outline" size="sm" onClick={onCancel} disabled={busy}>取消</Button>
          <Button size="sm" onClick={onSave} disabled={busy}>{busy ? busyLabel : saveLabel}</Button>
        </div>
      </div>

      {children}

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button variant="outline" onClick={onCancel} disabled={busy}>取消</Button>
        <Button onClick={onSave} disabled={busy}>{busy ? busyLabel : saveLabel}</Button>
      </div>
    </div>
  );
}
