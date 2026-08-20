'use client';

/* 各面板编辑弹窗底部的「日本語」区块。
 * 中英两栏的布局已经排满，日语字段集中放在可折叠区里，
 * 既不打乱既有排版，也让每个面板只需插入一行组件。 */
import { ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type JaField = { key: string; label: string; area?: boolean; placeholder?: string };

export default function JaFields<T extends Record<string, unknown>>({
  draft, setDraft, fields, idPrefix,
}: {
  draft: T;
  setDraft: (d: T) => void;
  fields: JaField[];
  idPrefix: string;
}) {
  const val = (k: string) => String(draft[k] ?? '');
  const filled = fields.filter((f) => val(f.key).trim()).length;
  return (
    <details className="group rounded-lg border bg-muted/30" open={filled > 0}>
      <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm select-none">
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        日本語
        <span className="text-xs text-muted-foreground">
          {filled ? `${filled}/${fields.length} 項目入力済み` : '未入力（日本語版には表示されません）'}
        </span>
      </summary>
      <div className="grid gap-4 border-t bg-background/60 p-3 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.key} className={`grid gap-2${f.area ? ' sm:col-span-2' : ''}`}>
            <Label htmlFor={`${idPrefix}-${f.key}`}>{f.label}</Label>
            {f.area ? (
              <Textarea
                id={`${idPrefix}-${f.key}`}
                className="min-h-24"
                placeholder={f.placeholder}
                value={val(f.key)}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              />
            ) : (
              <Input
                id={`${idPrefix}-${f.key}`}
                placeholder={f.placeholder}
                value={val(f.key)}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              />
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
