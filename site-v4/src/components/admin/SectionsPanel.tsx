'use client';

/* 业务范围（about）页区块编辑：类型化的双语内容块，拖拽即页面顺序。
 * 存的是纯文本，渲染时统一转义，只支持 **粗体** 一种内联标记——
 * 律师改内容不会写坏 HTML。渲染规则见 src/lib/sections.ts。 */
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, type SectionEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import { langCols, LANG_COL_LABELS } from './langCols';
import CoverPicker from './CoverPicker';
import EditPage from './EditPage';

type SecType = SectionEntry['type'];

const TYPES: { value: SecType; label: string; hint: string; placeholder: string }[] = [
  {
    value: 'para', label: '标题 + 段落', hint: '空一行分段；**两个星号**之间的字会加粗',
    placeholder: '第一段正文。\n\n第二段正文，**这几个字会加粗**。',
  },
  {
    value: 'list', label: '标题 + 列表', hint: '每行一条；想加灰色小字说明用 ||　分隔',
    placeholder: '北京市律师协会会员事务委员会 副秘书长\n某某奖项||面向全国律师评选的说明文字',
  },
  {
    value: 'work', label: '标题 + 著作卡片', hint: '每 3 行一张卡片（书名 / 出版信息 / 简介），卡片之间空一行',
    placeholder: '《一本书讲透数据资产入表》\n机械工业出版社 · 2023 · 核心作者\n简介正文……\n\n《第二本书》\n出版社 · 年份 · 角色\n简介正文……',
  },
  { value: 'image', label: '图片', hint: '中英文共用同一张；标题栏填的是图片说明（alt）', placeholder: '' },
  {
    value: 'keywords', label: '关键词行', hint: '页面顶部的一行灰色关键词', placeholder: '关键词：刑事辩护 · 非诉及资本市场 · 民商事争议解决',
  },
  {
    value: 'lede', label: '页首导语', hint: '页面最上方的大字导语（目前只有英文版在用）', placeholder: '',
  },
  {
    value: 'tags', label: '业务领域行', hint: '每行填一个领域，前台自动用「·」连接成一行',
    placeholder: '刑事辩护\n非诉及资本市场\n民商事争议解决\n数据合规及其他',
  },
];

const TYPE_LABEL = Object.fromEntries(TYPES.map((t) => [t.value, t.label])) as Record<SecType, string>;

type Draft = {
  type: SecType; heading: string; heading_en: string; heading_ja: string;
  body: string; body_en: string; body_ja: string;
  /* 新选的图片（base64），仅 image 类型用 */
  image: string;
};
const emptyBase: Draft = { type: 'para', heading: '', heading_en: '', heading_ja: '', body: '', body_en: '', body_ja: '', image: '' };

type Lang = 'zh' | 'en' | 'ja';
const LANGS: { lang: Lang; name: string; hk: 'heading' | 'heading_en' | 'heading_ja'; bk: 'body' | 'body_en' | 'body_ja' }[] = [
  { lang: 'zh', name: '中文', hk: 'heading', bk: 'body' },
  { lang: 'en', name: 'English', hk: 'heading_en', bk: 'body_en' },
  { lang: 'ja', name: '日本語', hk: 'heading_ja', bk: 'body_ja' },
];

/* 三种语言并排成三栏（中 / 英 / 日），每栏自上而下是小标题 + 正文，
 * 对照翻译时一眼能看全。日语不再折叠到底部的 JaFields 里。 */
function SectionFields({ draft, setDraft, idPrefix }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
}) {
  const meta = TYPES.find((t) => t.value === draft.type)!;
  const isImage = draft.type === 'image';
  /* tags 嵌在首页既有标签里，标题不参与渲染，只作后台识别名 */
  const isTags = draft.type === 'tags';
  const headingLabel: Record<Lang, string> = isImage
    ? { zh: '图片说明', en: 'Caption', ja: '画像の説明' }
    : isTags
      ? { zh: '区块名称（仅后台显示）', en: 'Name (admin only)', ja: '名称（管理画面のみ）' }
      : { zh: '小标题（留空则不显示标题）', en: 'Heading', ja: '小見出し' };
  const bodyLabel: Record<Lang, string> = { zh: '正文', en: 'Body', ja: '本文' };
  return (
    <div className="grid gap-4">
      <div className="grid gap-2 sm:max-w-sm">
        <Label>区块类型</Label>
        <Select value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v as SecType })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{meta.hint}</p>
      </div>

      {/* flex 列而非 grid 行：三栏内容长度不同，grid 的 stretch 会把 label 行拉高、上下错位 */}
      <div className="grid gap-4 md:grid-cols-3">
        {LANGS.map(({ lang, name, hk, bk }) => (
          <div key={lang} className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3">
            <div className="text-sm font-medium">{name}</div>
            <div className="grid gap-2">
              <Label htmlFor={`${idPrefix}-${hk}`}>{headingLabel[lang]}</Label>
              <Input
                id={`${idPrefix}-${hk}`}
                value={draft[hk]}
                onChange={(e) => setDraft({ ...draft, [hk]: e.target.value })}
              />
            </div>
            {!isImage && (
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor={`${idPrefix}-${bk}`}>{bodyLabel[lang]}</Label>
                <Textarea
                  id={`${idPrefix}-${bk}`}
                  className="min-h-80 flex-1 font-mono text-xs leading-relaxed"
                  placeholder={lang === 'zh' ? meta.placeholder : undefined}
                  value={draft[bk]}
                  onChange={(e) => setDraft({ ...draft, [bk]: e.target.value })}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {isImage ? (
        <div className="grid gap-2">
          <Label>图片（三种语言共用）</Label>
          <CoverPicker
            current={draft.body}
            image={draft.image}
            onChange={(d) => setDraft({ ...draft, image: d })}
            aspectClass="aspect-[2/1]"
            widthClass="w-64"
          />
          <p className="text-xs text-muted-foreground">
            也可直接填图片地址：
          </p>
          <Input
            value={draft.body}
            placeholder="/assets/photos/about-portrait.jpg"
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          某一栏正文留空，该语言的页面就不显示这个区块。
        </p>
      )}
    </div>
  );
}

/* 表格里的正文预览：折行压平，够看出是哪一块就行 */
const preview = (s: SectionEntry) =>
  (s.body || s.body_en || '').replace(/\s+/g, ' ').trim();

export default function SectionsPanel({ page, title, defaultType = 'para' }: {
  /* 归属页面：about（业务范围）/ home（首页） */
  page: string;
  title: string;
  defaultType?: SecType;
}) {
  const PAGE = page;
  const empty: Draft = { ...emptyBase, type: defaultType };
  const { items: all, loading, refresh } = useCol<SectionEntry>('sections');
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<SectionEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<SectionEntry | null>(null);

  const items = useMemo(() => all.filter((s) => s.page === PAGE), [all, PAGE]);

  const add = async () => {
    if (!draft.body.trim() && !draft.body_en.trim() && !draft.image) {
      return toast.error('中英文正文至少填一个');
    }
    setBusy(true);
    try {
      const { image, ...rest } = draft;
      await api({ op: 'add', col: 'sections', page: PAGE, ...rest, ...(image ? { image } : {}) });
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
      const { image, ...fields } = eDraft;
      await api({
        op: 'update', col: 'sections', key: editing.key,
        fields: { ...fields, page: PAGE },
        ...(image ? { image } : {}),
      });
      toast.success('已保存，页面即刻生效');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const openEdit = (v: SectionEntry) => {
    setEditing(v);
    setEDraft({
      type: v.type, heading: v.heading || '', heading_en: v.heading_en || '',
      heading_ja: v.heading_ja || '',
      body: v.body || '', body_en: v.body_en || '', body_ja: v.body_ja || '', image: '',
    });
  };

  const columns = useMemo<ColumnDef<SectionEntry>[]>(() => [
    {
      accessorKey: 'heading',
      header: '区块',
      cell: ({ row }) => (
        <span className="block max-w-48 truncate font-medium">
          {row.original.heading || row.original.heading_en || <span className="text-muted-foreground">（无标题）</span>}
        </span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'type',
      header: '类型',
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">
          {TYPE_LABEL[row.original.type] || row.original.type}
        </Badge>
      ),
    },
    {
      id: 'preview',
      header: '内容',
      cell: ({ row }) => (
        <span className="block max-w-96 truncate text-xs text-muted-foreground">{preview(row.original)}</span>
      ),
    },
    ...langCols<SectionEntry>(
      (v) => !!(v.body || v.type === 'image'),
      (v) => !!(v.body_en || v.type === 'image'),
         (v) => !!(v.body_ja || v.type === 'image'),
    ),
  ], []);

  const rowActions = useMemo(() => function actions(v: SectionEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => openEdit(v)}>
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
      <EditPage title="添加区块" onCancel={() => setAddOpen(false)} onSave={add} busy={busy} saveLabel="添加">
        <SectionFields draft={draft} setDraft={setDraft} idPrefix="sec-add" />
      </EditPage>
    );
  }

  if (editing) {
    return (
      <EditPage title="编辑区块" onCancel={() => setEditing(null)} onSave={saveEdit} busy={busy} saveLabel="保存">
        <SectionFields draft={eDraft} setDraft={setEDraft} idPrefix="sec-edit" />
      </EditPage>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        「{title}」的内容区块，表格顺序即页面从上到下的顺序，拖动左侧手柄可调整。
      </p>
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="sections"
          data={items}
          columns={columns}
          columnLabels={{ heading: '区块', type: '类型', preview: '内容', ...LANG_COL_LABELS }}
          searchText={(v) => `${v.heading || ''} ${v.heading_en || ''} ${v.body || ''} ${v.body_en || ''}`}
          searchPlaceholder="搜索区块标题或正文…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => { setDraft(empty); setAddOpen(true); }}>
              <Plus data-icon="inline-start" /> 添加区块
            </Button>
          }
        />
      )}



      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-2">
              {/* children 每次渲染都会求值，deleting 为 null 时不能解引用 */}
              将删除区块「{deleting?.heading || deleting?.heading_en || (deleting ? preview(deleting).slice(0, 30) : '')}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'sections', key: deleting.key });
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
