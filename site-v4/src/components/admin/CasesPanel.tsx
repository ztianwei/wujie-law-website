'use client';

/* 业务领域板块：案例业绩 CRUD（分类/分组副标题双语 + 案件名 + 结果 + 个人/团队归属） */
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
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, type CaseEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import JaFields, { type JaField } from './JaFields';
import { langCols, LANG_COL_LABELS } from './langCols';
import TagSelect from './TagSelect';

/* 预置一级分类（可自定义输入新分类） */
const CASE_CATS = ['刑事辩护', '非诉及资本市场', '民商事争议解决', '数据合规及其他'];
const CASE_CAT_EN: Record<string, string> = {
  刑事辩护: 'Criminal Defense',
  非诉及资本市场: 'Non-litigation & Capital Markets',
  民商事争议解决: 'Civil & Commercial Dispute Resolution',
  数据合规及其他: 'Data Compliance & Others',
};

/* 预置二级分类（按一级分类联动；可自定义输入） */
const CASE_SUBS: Record<string, string[]> = {
  刑事辩护: ['职务犯罪类（省部级、厅局级要案、专案）', '最高院死刑核准/复核类', '经济犯罪类', '其他'],
};
const CASE_SUB_EN: Record<string, string> = {
  '职务犯罪类（省部级、厅局级要案、专案）': 'Duty-related Crimes (Major & Special Cases)',
  '最高院死刑核准/复核类': 'SPC Death Penalty Review',
  经济犯罪类: 'Economic Crimes',
  其他: 'Others',
};
const SUB_NONE = '（无二级分类）';

type Draft = {
  cat: string; sub: string; cat_en: string; cat_ja: string; sub_en: string; sub_ja: string;
  name: string; result: string; name_en: string; name_ja: string; result_en: string; result_ja: string; personal: boolean;
};
const empty: Draft = {
  cat: CASE_CATS[0], sub: '', cat_en: CASE_CAT_EN[CASE_CATS[0]], cat_ja: '', sub_en: '', sub_ja: '',
  name: '', result: '', name_en: '', name_ja: '', result_en: '', result_ja: '', personal: true,
};

/* 选中已有分类时，自动带出该分类既有的英文名 */
const CASE_JA: JaField[] = [{ key: 'cat_ja', label: '分類' }, { key: 'sub_ja', label: 'サブ分類' }, { key: 'name_ja', label: '事件名', area: true }, { key: 'result_ja', label: '結果', area: true }];

function CaseFields({ draft, setDraft, idPrefix, items }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
  items: CaseEntry[];
}) {
  const catOptions = [...CASE_CATS, ...items.map((i) => i.cat)];
  const catEnOptions = [...Object.values(CASE_CAT_EN), ...items.map((i) => i.cat_en || '')];
  /* 二级分类选项随一级分类联动：该分类的预置二级 + 库里同分类已用过的二级 */
  const subOptions = [
    ...(CASE_SUBS[draft.cat] || []),
    ...items.filter((i) => i.cat === draft.cat).map((i) => i.sub || ''),
  ];
  const subEnOptions = [
    ...(CASE_SUBS[draft.cat] || []).map((s) => CASE_SUB_EN[s] || ''),
    ...items.filter((i) => i.cat === draft.cat).map((i) => i.sub_en || ''),
  ];
  const pickCat = (v: string) => {
    const peer = items.find((i) => i.cat === v);
    /* 换一级分类时，若原二级不属于新分类则清空 */
    const nextSubs = [
      ...(CASE_SUBS[v] || []),
      ...items.filter((i) => i.cat === v).map((i) => i.sub || ''),
    ];
    const keepSub = draft.sub && nextSubs.includes(draft.sub);
    setDraft({
      ...draft, cat: v,
      cat_en: draft.cat_en && draft.cat_en !== (CASE_CAT_EN[draft.cat] || '')
        ? draft.cat_en : (CASE_CAT_EN[v] || peer?.cat_en || ''),
      sub: keepSub ? draft.sub : '',
      sub_en: keepSub ? draft.sub_en : '',
    });
  };
  const pickSub = (v: string) => {
    if (v === SUB_NONE || !v) return setDraft({ ...draft, sub: '', sub_en: '' });
    const peer = items.find((i) => i.cat === draft.cat && i.sub === v);
    setDraft({
      ...draft, sub: v,
      sub_en: draft.sub_en && draft.sub_en !== (CASE_SUB_EN[draft.sub] || '')
        ? draft.sub_en : (CASE_SUB_EN[v] || peer?.sub_en || ''),
    });
  };
  const field = (k: 'name' | 'name_en', label: string, placeholder = '') => (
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
  const area = (k: 'result' | 'result_en', label: string) => (
    <div className="grid gap-2">
      <Label htmlFor={`${idPrefix}-${k}`}>{label}</Label>
      <Textarea
        id={`${idPrefix}-${k}`}
        className="min-h-20"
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
          <TagSelect value={draft.cat} onChange={pickCat} options={catOptions} />
        </div>
        <div className="grid gap-2">
          <Label>Category (English)</Label>
          <TagSelect
            value={draft.cat_en}
            onChange={(v) => setDraft({ ...draft, cat_en: v })}
            options={catEnOptions}
            placeholder="Shown on the English practice page"
          />
        </div>
        <div className="grid gap-2">
          <Label>二级分类（中文，可选）</Label>
          <TagSelect
            value={draft.sub}
            onChange={pickSub}
            options={[SUB_NONE, ...subOptions]}
            placeholder="无二级分类"
          />
        </div>
        <div className="grid gap-2">
          <Label>Subcategory (English)</Label>
          <TagSelect
            value={draft.sub_en}
            onChange={(v) => setDraft({ ...draft, sub_en: v === SUB_NONE ? '' : v })}
            options={[SUB_NONE, ...subEnOptions]}
            placeholder="Shown on the English practice page"
          />
        </div>
        {field('name', '案件名称（中文）')}
        {field('name_en', 'Case name (English)', 'Appears on the English site once filled')}
        {area('result', '结果描述（中文）')}
        {area('result_en', 'Result (English)')}
      </div>
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={CASE_JA} />
    </>
  );
}

export default function CasesPanel() {
  const { items, loading, refresh } = useCol<CaseEntry>('cases');
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<CaseEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<CaseEntry | null>(null);

  const add = async () => {
    if (!draft.cat.trim() || !draft.name.trim()) return toast.error('请填写分类和案件名称');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'cases', ...draft });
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
      await api({ op: 'update', col: 'cases', key: editing.key, fields: eDraft });
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<CaseEntry>[]>(() => [
    {
      accessorKey: 'name',
      header: '案件名称',
      cell: ({ row }) => (
        <span className="block max-w-96 truncate font-medium">{row.original.name}</span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'cat',
      header: '分类',
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.cat}</Badge>
      ),
    },
    {
      accessorKey: 'sub',
      header: '二级分类',
      cell: ({ row }) => row.original.sub ? (
        <Badge variant="outline" className="max-w-56 truncate px-1.5 text-muted-foreground">{row.original.sub}</Badge>
      ) : <span className="text-muted-foreground">—</span>,
    },
    ...langCols<CaseEntry>(
      (v) => !!v.name,
      (v) => !!v.name_en,
         (v) => !!v.name_ja,
    ),
  ], []);

  const rowActions = useMemo(() => function actions(v: CaseEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(v);
          setEDraft({
            cat: v.cat || CASE_CATS[0], sub: v.sub || '', cat_en: v.cat_en || '', cat_ja: v.cat_ja || '', sub_en: v.sub_en || '', sub_ja: v.sub_ja || '',
            name: v.name || '', result: v.result || '',
            name_en: v.name_en || '', name_ja: v.name_ja || '', result_en: v.result_en || '', result_ja: v.result_ja || '',
            personal: v.personal !== false,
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
          col="cases"
          data={items}
          columns={columns}
          columnLabels={{ name: '案件名称', cat: '分类', sub: '二级分类', ...LANG_COL_LABELS }}
          searchText={(v) => `${v.name} ${v.result} ${v.cat} ${v.sub || ''}`}
          searchPlaceholder="搜索案件名称或结果…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus data-icon="inline-start" /> 添加案例
            </Button>
          }
        />
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>添加案例</DialogTitle></DialogHeader>
          <CaseFields draft={draft} setDraft={setDraft} idPrefix="c-add" items={items} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>取消</Button>
            <Button onClick={add} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>编辑案例</DialogTitle></DialogHeader>
          <CaseFields draft={eDraft} setDraft={setEDraft} idPrefix="c-edit" items={items} />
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
              将删除「{deleting?.name}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'cases', key: deleting.key });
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
