'use client';

/* 文章观点板块：列表（dashboard-01 风格数据表）+ 全宽编辑视图。
 * 编辑视图 = 元信息字段 + 中/英/日三个富文本正文（RichEditor）。
 * 有正文的文章前台链到站内详情页 /articles/<key>，没有正文的仍外链 url。 */
import { useCallback, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, ExternalLink, FileText, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, useCol, compressImage, CAT_EN_MAP, type ArticleEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import JaFields, { type JaField } from './JaFields';
import { langCols, LANG_COL_LABELS } from './langCols';
import RichEditor from './RichEditor';
import TagSelect from './TagSelect';

type Draft = {
  title: string; title_en: string; title_ja: string;
  subtitle: string; subtitle_en: string; subtitle_ja: string;
  tag: string; tag_en: string; tag_ja: string;
  source: string; date: string; url: string;
  content: string; content_en: string; content_ja: string;
};
const empty: Draft = {
  title: '', title_en: '', title_ja: '', subtitle: '', subtitle_en: '', subtitle_ja: '', tag: '', tag_en: '', tag_ja: '',
  source: '公众号文章', date: '', url: '', content: '', content_en: '', content_ja: '',
};
const toDraft = (a: ArticleEntry): Draft => ({
  title: a.title || '', title_en: a.title_en || '', title_ja: a.title_ja || '',
  subtitle: a.subtitle || '', subtitle_en: a.subtitle_en || '', subtitle_ja: a.subtitle_ja || '',
  tag: a.tag || '', tag_en: a.tag_en || '', tag_ja: a.tag_ja || '',
  source: a.source || '', date: a.date || '', url: a.url || '',
  content: a.content || '', content_en: a.content_en || '', content_ja: a.content_ja || '',
});

const ARTICLE_JA: JaField[] = [{ key: 'tag_ja', label: 'タグ' }, { key: 'title_ja', label: 'タイトル', area: true }, { key: 'subtitle_ja', label: 'サブタイトル', area: true }];

/* 元信息字段：双语中英左右两栏；其余两列排布；日语折叠在底部 */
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
      {field('subtitle', '副标题（中文，可选）', 'text', '显示在标题下方')}
      {field('subtitle_en', 'Subtitle (English, optional)')}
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
      {field('url', '原文链接（可选）', 'text', '填了正文时作为「原文」出处；没有正文时列表直接外链到这里')}
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={ARTICLE_JA} />
    </>
  );
}

/* 正文插图上传：浏览器端压到 1400px，经 manage API 落盘，返回 URL */
async function uploadBodyImage(key: string, file: File) {
  const image = await compressImage(file, 1400);
  const d = await api({ op: 'upload', col: 'articles', key, image, imageType: 'image/jpeg' });
  return d.url as string;
}

function ArticleEditor({ article, tagOptions, tagEnOptions, onDone }: {
  article: ArticleEntry | null;   /* null = 新建 */
  tagOptions: string[];
  tagEnOptions: string[];
  onDone: (changed: boolean) => void;
}) {
  const [draft, setDraft] = useState<Draft>(article ? toDraft(article) : empty);
  const [busy, setBusy] = useState(false);
  const uploadKey = article?.key || 'draft';
  const upload = useCallback((f: File) => uploadBodyImage(uploadKey, f), [uploadKey]);

  const save = async () => {
    if (!draft.title.trim()) return toast.error('请填写标题');
    setBusy(true);
    try {
      if (article) {
        await api({ op: 'update', col: 'articles', key: article.key, fields: draft });
        toast.success('已保存，页面即刻生效');
      } else {
        await api({ op: 'add', col: 'articles', ...draft });
        toast.success('已添加，页面即刻生效');
      }
      onDone(true);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const filled = (s: string) => s.replace(/<[^>]+>/g, '').trim().length > 0 || /<img/.test(s);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => onDone(false)}>
          <ArrowLeft data-icon="inline-start" /> 返回列表
        </Button>
        <h2 className="text-base font-semibold">{article ? '编辑文章' : '添加文章'}</h2>
        <div className="ml-auto flex items-center gap-2">
          {article && (draft.content || draft.content_en || draft.content_ja) && (
            <Button variant="outline" size="sm" asChild>
              <a href={`/articles/${article.key}`} target="_blank" rel="noopener">
                <ExternalLink data-icon="inline-start" /> 预览
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onDone(false)} disabled={busy}>取消</Button>
          <Button size="sm" onClick={save} disabled={busy}>{busy ? '保存中…' : '保存'}</Button>
        </div>
      </div>

      <ArticleFields draft={draft} setDraft={setDraft} idPrefix="a-ed" tagOptions={tagOptions} tagEnOptions={tagEnOptions} />

      <div className="grid gap-2">
        <Label>正文</Label>
        <p className="text-xs text-muted-foreground">
          填了正文的文章在前台点开站内详情页；英文 / 日文正文留空时，对应语言的详情页先显示中文正文。
        </p>
        <Tabs defaultValue="zh">
          <TabsList>
            <TabsTrigger value="zh">中文{filled(draft.content) && <FileText className="size-3.5 opacity-60" />}</TabsTrigger>
            <TabsTrigger value="en">English{filled(draft.content_en) && <FileText className="size-3.5 opacity-60" />}</TabsTrigger>
            <TabsTrigger value="ja">日本語{filled(draft.content_ja) && <FileText className="size-3.5 opacity-60" />}</TabsTrigger>
          </TabsList>
          {/* 三个编辑器各自独立实例；RichEditor 只取初始值，切换 Tab 卸载重建时从 draft 恢复 */}
          <TabsContent value="zh">
            <RichEditor value={draft.content} onChange={(html) => setDraft((d) => ({ ...d, content: html }))} uploadImage={upload} placeholder="在此粘贴或输入中文正文…" />
          </TabsContent>
          <TabsContent value="en">
            <RichEditor value={draft.content_en} onChange={(html) => setDraft((d) => ({ ...d, content_en: html }))} uploadImage={upload} placeholder="English body (optional)…" />
          </TabsContent>
          <TabsContent value="ja">
            <RichEditor value={draft.content_ja} onChange={(html) => setDraft((d) => ({ ...d, content_ja: html }))} uploadImage={upload} placeholder="日本語本文（任意）…" />
          </TabsContent>
        </Tabs>
      </div>

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button variant="outline" onClick={() => onDone(false)} disabled={busy}>取消</Button>
        <Button onClick={save} disabled={busy}>{busy ? '保存中…' : '保存'}</Button>
      </div>
    </div>
  );
}

export default function ArticlesPanel() {
  const { items, loading, refresh } = useCol<ArticleEntry>('articles');
  const tagOptions = ['刑事辩护', '刑事合规', '数据合规', '民商事', ...items.map((i) => i.tag || '')];
  const tagEnOptions = [...Object.values(CAT_EN_MAP), ...items.map((i) => i.tag_en || '')];
  /* view: 列表 / 新建 / 编辑某篇 */
  const [view, setView] = useState<{ mode: 'list' } | { mode: 'edit'; article: ArticleEntry | null }>({ mode: 'list' });
  const [deleting, setDeleting] = useState<ArticleEntry | null>(null);

  const columns = useMemo<ColumnDef<ArticleEntry>[]>(() => [
    {
      accessorKey: 'title',
      header: '标题',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5 font-medium">
          {row.original.title}
          {row.original.content && <FileText className="size-3.5 shrink-0 text-muted-foreground" aria-label="有站内正文" />}
        </span>
      ),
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
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setView({ mode: 'edit', article: a })}>
          编辑
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setDeleting(a)}>
          删除
        </Button>
      </>
    );
  }, []);

  if (view.mode === 'edit') {
    return (
      <ArticleEditor
        /* key 保证切换文章时编辑器重建 */
        key={view.article?.key || 'new'}
        article={view.article}
        tagOptions={tagOptions}
        tagEnOptions={tagEnOptions}
        onDone={(changed) => { setView({ mode: 'list' }); if (changed) refresh(); }}
      />
    );
  }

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
            <Button size="sm" onClick={() => setView({ mode: 'edit', article: null })}>
              <Plus data-icon="inline-start" /> 添加文章
            </Button>
          }
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-2">
              将删除「{deleting?.title}」及其正文插图，此操作不可撤销。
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
