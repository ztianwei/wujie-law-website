'use client';

/* 文章观点板块：五字段 + 可选英文标题 + dashboard-01 风格数据表 */
import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, useCol, CAT_EN_MAP, type ArticleEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import JaFields, { type JaField } from './JaFields';
import { langCols, LANG_COL_LABELS } from './langCols';
import TagSelect from './TagSelect';

type Draft = { title: string; title_en: string; title_ja: string; tag: string; tag_en: string; tag_ja: string; source: string; date: string; url: string };
const empty: Draft = { title: '', title_en: '', title_ja: '', tag: '', tag_en: '', tag_ja: '', source: '公众号文章', date: '', url: '' };

/* 双语字段中英左右两栏；其余字段两列排布 */
const ARTICLE_JA: JaField[] = [{ key: 'tag_ja', label: 'タグ' }, { key: 'title_ja', label: 'タイトル', area: true }];

function ArticleFields({ draft, setDraft, idPrefix, tagOptions, tagEnOptions }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
  tagOptions: string[];
  tagEnOptions: string[];
}) {
  const field = (k: keyof Draft, label: string, type = 'text', placeholder = '') => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${k}`}>{label}</Label>
      <Input
        id={`${idPrefix}-${k}`}
        type={type}
        placeholder={placeholder}
        value={draft[k]}
        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
      />
    </div>
  );
  return (
    <>
    <div className="grid gap-4 sm:grid-cols-2">
      {field('title', '标题（中文）')}
      {field('title_en', 'Title (English)', 'text', 'Appears on the English site once filled')}
      <div className="grid gap-2">
        <Label>分类（中文）</Label>
        <TagSelect
          value={draft.tag}
          onChange={(v) => setDraft({
            ...draft, tag: v,
            /* 选中已知分类且英文栏为空/仍是旧自动值时，自动带出英文名 */
            tag_en: draft.tag_en && draft.tag_en !== (CAT_EN_MAP[draft.tag] || '')
              ? draft.tag_en : (CAT_EN_MAP[v] || ''),
          })}
          options={tagOptions}
        />
      </div>
      <div className="grid gap-2">
        <Label>Category (English)</Label>
        <TagSelect
          value={draft.tag_en}
          onChange={(v) => setDraft({ ...draft, tag_en: v })}
          options={tagEnOptions}
          placeholder="Shown on the English article list"
        />
      </div>
      {field('source', '来源（如：公众号文章）')}
      {field('date', '日期', 'date')}
      {field('url', '文章链接')}
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={ARTICLE_JA} />
    </>
  );
}

export default function ArticlesPanel() {
  const { items, loading, refresh } = useCol<ArticleEntry>('articles');
  const tagOptions = ['刑事辩护', '刑事合规', '数据合规', '民商事', ...items.map((i) => i.tag || '')];
  const tagEnOptions = [...Object.values(CAT_EN_MAP), ...items.map((i) => i.tag_en || '')];
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<ArticleEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<ArticleEntry | null>(null);

  const add = async () => {
    if (!draft.title.trim()) return toast.error('请填写标题');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'articles', ...draft });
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
      await api({ op: 'update', col: 'articles', key: editing.key, fields: eDraft });
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<ArticleEntry>[]>(() => [
    {
      accessorKey: 'title',
      header: '标题',
      cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
      enableHiding: false,
    },
    {
      accessorKey: 'tag',
      header: '分类',
      cell: ({ row }) => (row.original.tag || row.original.tag_en) ? (
        <span className="inline-flex items-center gap-1.5">
          {row.original.tag && (
            <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.tag}</Badge>
          )}
          {row.original.tag_en && (
            <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.tag_en}</Badge>
          )}
        </span>
      ) : null,
    },
    { accessorKey: 'source', header: '来源' },
    { accessorKey: 'date', header: '日期' },
    ...langCols<ArticleEntry>(
      (v) => !!v.title,
      (v) => !!v.title_en,
         (v) => !!v.title_ja,
    ),
  ], []);

  const rowActions = useMemo(() => function actions(a: ArticleEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(a);
          setEDraft({
            title: a.title || '', title_en: a.title_en || '', title_ja: a.title_ja || '', tag: a.tag || '', tag_en: a.tag_en || '', tag_ja: a.tag_ja || '',
            source: a.source || '', date: a.date || '', url: a.url || '',
          });
        }}>
          编辑
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setDeleting(a)}>
          删除
        </Button>
      </>
    );
  }, []);

  return (
    <div className="grid gap-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="articles"
          data={items}
          columns={columns}
          columnLabels={{ title: '标题', tag: '分类', source: '来源', date: '日期', ...LANG_COL_LABELS }}
          searchText={(a) => `${a.title} ${a.title_en || ''} ${a.tag || ''} ${a.source || ''}`}
          searchPlaceholder="搜索标题或分类…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus data-icon="inline-start" /> 添加文章
            </Button>
          }
        />
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>添加文章</DialogTitle></DialogHeader>
          <ArticleFields draft={draft} setDraft={setDraft} idPrefix="a-add" tagOptions={tagOptions} tagEnOptions={tagEnOptions} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>取消</Button>
            <Button onClick={add} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>编辑文章</DialogTitle></DialogHeader>
          <ArticleFields draft={eDraft} setDraft={setEDraft} idPrefix="a-edit" tagOptions={tagOptions} tagEnOptions={tagEnOptions} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>取消</Button>
            <Button onClick={saveEdit} disabled={busy}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-2">
              将删除「{deleting?.title}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'articles', key: deleting.key });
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
