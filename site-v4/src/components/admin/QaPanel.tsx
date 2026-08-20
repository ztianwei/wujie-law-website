'use client';

/* 在线问答板块：分类 + 问答 + 可选英文问答 + dashboard-01 风格数据表 */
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, QA_CATS, CAT_EN_MAP, type QaEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import JaFields, { type JaField } from './JaFields';
import { langCols, LANG_COL_LABELS } from './langCols';
import TagSelect from './TagSelect';

export type QaDraft = { cat: string; cat_en: string; cat_ja: string; q: string; a: string; q_en: string; q_ja: string; a_en: string; a_ja: string };
export const emptyQaDraft: QaDraft = { cat: QA_CATS[0], cat_en: CAT_EN_MAP[QA_CATS[0]] || '', cat_ja: '', q: '', a: '', q_en: '', q_ja: '', a_en: '', a_ja: '' };
type Draft = QaDraft;
const empty = emptyQaDraft;

/* 双语字段中英左右两栏：分类|英文分类、问题|英文问题、回答|英文回答（客户提问「收录为问答」也复用） */
export const QA_JA: JaField[] = [{ key: 'cat_ja', label: '分類' }, { key: 'q_ja', label: '質問', area: true }, { key: 'a_ja', label: '回答', area: true }];

export function QaFields({ draft, setDraft, idPrefix, catOptions, catEnOptions }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
  catOptions: string[];
  catEnOptions: string[];
}) {
  const area = (k: 'q' | 'a' | 'q_en' | 'a_en', label: string, tall = false, placeholder = '') => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${k}`}>{label}</Label>
      <Textarea
        id={`${idPrefix}-${k}`}
        className={tall ? 'min-h-32' : 'min-h-16'}
        placeholder={placeholder}
        value={draft[k]}
        onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
      />
    </div>
  );
  return (
    <>
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label>分类（中文）</Label>
          <TagSelect
            value={draft.cat}
            onChange={(v) => setDraft({
              ...draft, cat: v,
              /* 选中已知分类且英文栏为空/仍是旧自动值时，自动带出英文名 */
              cat_en: draft.cat_en && draft.cat_en !== (CAT_EN_MAP[draft.cat] || '')
                ? draft.cat_en : (CAT_EN_MAP[v] || ''),
            })}
            options={catOptions}
          />
        </div>
        <div className="grid gap-2">
          <Label>Category (English)</Label>
          <TagSelect
            value={draft.cat_en}
            onChange={(v) => setDraft({ ...draft, cat_en: v })}
            options={catEnOptions}
            placeholder="Shown as the filter chip on the English site"
          />
        </div>
        {area('q', '问题（中文）')}
        {area('q_en', 'Question (English)', false, 'Appears on the English site when both English fields are filled')}
        {area('a', '回答（中文）', true)}
        {area('a_en', 'Answer (English)', true)}
      </div>
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={QA_JA} />
    </>
  );
}

export default function QaPanel() {
  const { items, loading, refresh } = useCol<QaEntry>('qa');
  const catOptions = [...QA_CATS, ...items.map((i) => i.cat)];
  const catEnOptions = [...Object.values(CAT_EN_MAP), ...items.map((i) => i.cat_en || '')];
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<QaEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<QaEntry | null>(null);

  const add = async () => {
    if (!draft.q.trim() || !draft.a.trim()) return toast.error('请填写问题和回答');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'qa', ...draft });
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
      await api({ op: 'update', col: 'qa', key: editing.key, fields: eDraft });
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<QaEntry>[]>(() => [
    {
      accessorKey: 'q',
      header: '问题',
      cell: ({ row }) => (
        <span className="block max-w-96 truncate font-medium">{row.original.q}</span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'cat',
      header: '分类',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5">
          <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.cat}</Badge>
          {row.original.cat_en && (
            <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.cat_en}</Badge>
          )}
        </span>
      ),
    },
    ...langCols<QaEntry>(
      (v) => !!(v.q && v.a),
      (v) => !!(v.q_en && v.a_en),
         (v) => !!(v.q_ja && v.a_ja),
    ),
  ], []);

  const rowActions = useMemo(() => function actions(v: QaEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(v);
          setEDraft({
            cat: v.cat || QA_CATS[0], cat_en: v.cat_en || '', cat_ja: v.cat_ja || '', q: v.q || '', a: v.a || '',
            q_en: v.q_en || '', q_ja: v.q_ja || '', a_en: v.a_en || '', a_ja: v.a_ja || '',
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

  return (
    <div className="grid gap-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="qa"
          data={items}
          columns={columns}
          columnLabels={{ q: '问题', cat: '分类', ...LANG_COL_LABELS }}
          searchText={(v) => `${v.q} ${v.a} ${v.cat}`}
          searchPlaceholder="搜索问题或回答…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus data-icon="inline-start" /> 添加问答
            </Button>
          }
        />
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>添加问答</DialogTitle></DialogHeader>
          <QaFields draft={draft} setDraft={setDraft} idPrefix="q-add" catOptions={catOptions} catEnOptions={catEnOptions} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>取消</Button>
            <Button onClick={add} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>编辑问答</DialogTitle></DialogHeader>
          <QaFields draft={eDraft} setDraft={setEDraft} idPrefix="q-edit" catOptions={catOptions} catEnOptions={catEnOptions} />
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
              将删除「{deleting?.q}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'qa', key: deleting.key });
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
