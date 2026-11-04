'use client';

/* 武婕语录板块：主题/语录/来源双语 CRUD */
import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, type QuoteEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import LangColumns from './LangColumns';
import EditPage from './EditPage';
import { langCols, LANG_COL_LABELS } from './langCols';
import TagSelect from './TagSelect';

type Draft = {
  cat: string; text: string; source: string;
  cat_en: string; cat_ja: string; text_en: string; text_ja: string; source_en: string; source_ja: string;
};
const empty: Draft = { cat: '', text: '', source: '', cat_en: '', cat_ja: '', text_en: '', text_ja: '', source_en: '', source_ja: '' };


function QuoteFields({ draft, setDraft, idPrefix, items }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
  items: QuoteEntry[];
}) {
  const catOptions = items.map((i) => i.cat);
  const catEnOptions = items.map((i) => i.cat_en || '');
  /* 选中已有主题时自动带出其英文名 */
  const pickCat = (v: string) => {
    const peer = items.find((i) => i.cat === v);
    setDraft({ ...draft, cat: v, cat_en: draft.cat_en || peer?.cat_en || '' });
  };
  const area = (k: 'text' | 'text_en' | 'text_ja', label: string, placeholder = '') => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${k}`}>{label}</Label>
      <Textarea
        id={`${idPrefix}-${k}`}
        className="min-h-32"
        placeholder={placeholder}
        value={draft[k]}
        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
      />
    </div>
  );
  const field = (k: 'source' | 'source_en' | 'source_ja' | 'cat_ja', label: string, placeholder = '') => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${k}`}>{label}</Label>
      <Input
        id={`${idPrefix}-${k}`}
        placeholder={placeholder}
        value={draft[k]}
        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
      />
    </div>
  );
  return (
    <LangColumns
      zh={<>
        <div className="grid gap-2">
          <Label>主题</Label>
          <TagSelect value={draft.cat} onChange={pickCat} options={catOptions} placeholder="选择或输入主题…" />
        </div>
        {area('text', '语录')}
        {field('source', '来源（可选）', '如：凉子访谈录')}
      </>}
      en={<>
        <div className="grid gap-2">
          <Label>Theme</Label>
          <TagSelect
            value={draft.cat_en}
            onChange={(v) => setDraft({ ...draft, cat_en: v })}
            options={catEnOptions}
            placeholder="Section heading on the English site"
          />
        </div>
        {area('text_en', 'Quote', 'Appears on the English site once theme and quote are filled')}
        {field('source_en', 'Source')}
      </>}
      ja={<>
        {field('cat_ja', 'テーマ')}
        {area('text_ja', '語録')}
        {field('source_ja', '出典')}
      </>}
      hint="英文 / 日文的主题和语录都填了，该语言页面才显示这条。"
    />
  );
}

export default function QuotesPanel() {
  const { items, loading, refresh } = useCol<QuoteEntry>('quotes');
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<QuoteEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<QuoteEntry | null>(null);

  const add = async () => {
    if (!draft.cat.trim() || !draft.text.trim()) return toast.error('请填写主题和语录内容');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'quotes', ...draft });
      toast.success('已添加，页面即刻生效');
      setDraft(empty);
      setAddOpen(false);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const saveEdit = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await api({ op: 'update', col: 'quotes', key: editing.key, fields: eDraft });
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<QuoteEntry>[]>(() => [
    {
      accessorKey: 'text',
      header: '语录',
      cell: ({ row }) => (
        <span className="block max-w-96 truncate font-medium">{row.original.text}</span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'cat',
      header: '主题',
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.cat}</Badge>
      ),
    },
    {
      accessorKey: 'source',
      header: '来源',
      cell: ({ row }) => (
        <span className="block max-w-56 truncate text-xs text-muted-foreground">{row.original.source}</span>
      ),
    },
    ...langCols<QuoteEntry>(
      (v) => !!v.text,
      (v) => !!(v.cat_en && v.text_en),
         (v) => !!(v.cat_ja && v.text_ja),
    ),
  ], []);

  const rowActions = useMemo(() => function actions(v: QuoteEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(v);
          setEDraft({
            cat: v.cat || '', text: v.text || '', source: v.source || '',
            cat_en: v.cat_en || '', cat_ja: v.cat_ja || '', text_en: v.text_en || '', text_ja: v.text_ja || '', source_en: v.source_en || '', source_ja: v.source_ja || '',
          });
        }}>
          编辑
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setDeleting(v)}>
          删除
        </Button>
      </>
    );
  }, []);

  if (addOpen) {
    return (
      <EditPage title="添加语录" onCancel={() => setAddOpen(false)} onSave={add} busy={busy} saveLabel="添加">
        <QuoteFields draft={draft} setDraft={setDraft} idPrefix="qt-add" items={items} />
      </EditPage>
    );
  }

  if (editing) {
    return (
      <EditPage title="编辑语录" onCancel={() => setEditing(null)} onSave={saveEdit} busy={busy} saveLabel="保存">
        <QuoteFields draft={eDraft} setDraft={setEDraft} idPrefix="qt-edit" items={items} />
      </EditPage>
    );
  }

  return (
    <div className="grid gap-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="quotes"
          data={items}
          columns={columns}
          columnLabels={{ text: '语录', cat: '主题', source: '来源', ...LANG_COL_LABELS }}
          searchText={(v) => `${v.text} ${v.cat} ${v.source || ''}`}
          searchPlaceholder="搜索语录、主题或来源…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus data-icon="inline-start" /> 添加语录
            </Button>
          }
        />
      )}



      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-2">
              将删除「{deleting?.text?.slice(0, 30)}…」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'quotes', key: deleting.key });
                toast.success('已删除');
                setDeleting(null);
                refresh();
              } catch (e) { toast.error((e as Error).message); }
            }}>
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
