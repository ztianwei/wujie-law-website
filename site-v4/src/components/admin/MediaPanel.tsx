'use client';

/* 采访集锦板块：上半部管理主题（名称/简介双语，拖拽排序 = 页面分组顺序），
 * 下半部管理报道条目（下拉选所属主题）。 */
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, type MediaEntry, type MediaTheme } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import JaFields, { type JaField } from './JaFields';
import { langCols, LANG_COL_LABELS } from './langCols';
import CoverPicker from './CoverPicker';

/* ---------- 主题 ---------- */

type ThemeDraft = { name: string; name_en: string; name_ja: string; intro: string; intro_en: string; intro_ja: string };
const emptyTheme: ThemeDraft = { name: '', name_en: '', name_ja: '', intro: '', intro_en: '', intro_ja: '' };

const THEME_JA: JaField[] = [{ key: 'name_ja', label: 'テーマ名' }, { key: 'intro_ja', label: '紹介', area: true }];

function ThemeFields({ draft, setDraft, idPrefix }: {
  draft: ThemeDraft;
  setDraft: (d: ThemeDraft) => void;
  idPrefix: string;
}) {
  return (
    <>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-name`}>主题名称（中文）</Label>
        <Input
          id={`${idPrefix}-name`}
          placeholder="如：「以房养老」骗局公益法律援助"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-name-en`}>Theme (English)</Label>
        <Input
          id={`${idPrefix}-name-en`}
          placeholder="Shown as the section heading on the English site"
          value={draft.name_en}
          onChange={(e) => setDraft({ ...draft, name_en: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-intro`}>主题简介（中文，可选）</Label>
        <Textarea
          id={`${idPrefix}-intro`}
          className="min-h-24"
          value={draft.intro}
          onChange={(e) => setDraft({ ...draft, intro: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-intro-en`}>Intro (English)</Label>
        <Textarea
          id={`${idPrefix}-intro-en`}
          className="min-h-24"
          value={draft.intro_en}
          onChange={(e) => setDraft({ ...draft, intro_en: e.target.value })}
        />
      </div>
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={THEME_JA} />
    </>
  );
}

/* ---------- 报道条目 ---------- */

type Draft = {
  theme: string;
  year: string; title: string; desc: string; url: string; caption: string;
  year_en: string; year_ja: string; title_en: string; title_ja: string; desc_en: string; desc_ja: string;
  /* 新选配图（dataURL），提交时上传；current 为条目现有配图地址 */
  image: string;
};
const empty: Draft = {
  theme: '', year: '', title: '', desc: '', url: '', caption: '',
  year_en: '', year_ja: '', title_en: '', title_ja: '', desc_en: '', desc_ja: '', image: '',
};

const NO_THEME = '__none__';

const MEDIA_JA: JaField[] = [{ key: 'year_ja', label: '年' }, { key: 'title_ja', label: 'タイトル' }, { key: 'desc_ja', label: '説明', area: true }];

function MediaFields({ draft, setDraft, idPrefix, current, themes }: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  idPrefix: string;
  current?: string;
  themes: MediaTheme[];
}) {
  const field = (k: keyof Draft, label: string, placeholder = '') => (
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
  const area = (k: 'desc' | 'desc_en', label: string) => (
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
      <div className="grid gap-2">
        <Label>所属主题</Label>
        <Select
          value={draft.theme || NO_THEME}
          onValueChange={(v) => setDraft({ ...draft, theme: v === NO_THEME ? '' : v })}
        >
          <SelectTrigger className="sm:w-80"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_THEME}>（无主题）</SelectItem>
            {themes.map((t) => <SelectItem key={t.key} value={t.key}>{t.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('year', '年份标签（中文）', '如：2017 / 追踪')}
        {field('year_en', 'Year (English)', 'e.g. 2017 / Ongoing')}
        {field('title', '标题（中文）')}
        {field('title_en', 'Title (English)', 'Appears on the English site once filled')}
        {area('desc', '描述（中文）')}
        {area('desc_en', 'Description (English)')}
      </div>
      {field('url', '外部链接（可选）', '报道原文地址，填写后标题可点击跳转')}
      <div className="grid gap-2">
        <Label>配图（可选，横版）</Label>
        <CoverPicker
          current={current}
          image={draft.image}
          onChange={(d) => setDraft({ ...draft, image: d })}
          aspectClass="aspect-video"
          widthClass="w-56"
        />
      </div>
      {field('caption', '图注（可选，中文，显示在配图下方）')}
    </div>
    <JaFields draft={draft} setDraft={setDraft} idPrefix={idPrefix} fields={MEDIA_JA} />
    </>
  );
}

export default function MediaPanel() {
  const { items, loading, refresh } = useCol<MediaEntry>('media');
  const { items: themes, loading: themesLoading, refresh: refreshThemes } = useCol<MediaTheme>('mediathemes');
  const themeName = (key?: string) => themes.find((t) => t.key === key)?.name || '';

  /* 主题状态 */
  const [themeAddOpen, setThemeAddOpen] = useState(false);
  const [themeDraft, setThemeDraft] = useState<ThemeDraft>(emptyTheme);
  const [themeEditing, setThemeEditing] = useState<MediaTheme | null>(null);
  const [themeEDraft, setThemeEDraft] = useState<ThemeDraft>(emptyTheme);
  const [themeDeleting, setThemeDeleting] = useState<MediaTheme | null>(null);

  /* 条目状态 */
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<MediaEntry | null>(null);
  const [eDraft, setEDraft] = useState<Draft>(empty);
  const [deleting, setDeleting] = useState<MediaEntry | null>(null);

  const addTheme = async () => {
    if (!themeDraft.name.trim()) return toast.error('请填写主题名称');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'mediathemes', ...themeDraft });
      toast.success('主题已添加');
      setThemeDraft(emptyTheme);
      setThemeAddOpen(false);
      refreshThemes();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const saveTheme = async () => {
    if (!themeEditing) return;
    setBusy(true);
    try {
      await api({ op: 'update', col: 'mediathemes', key: themeEditing.key, fields: themeEDraft });
      toast.success('已保存');
      setThemeEditing(null);
      refreshThemes();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const add = async () => {
    if (!draft.title.trim()) return toast.error('请填写标题');
    setBusy(true);
    try {
      const { image, ...rest } = draft;
      await api({ op: 'add', col: 'media', ...rest, ...(image ? { image, imageType: 'image/jpeg' } : {}) });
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
        op: 'update', col: 'media', key: editing.key, fields,
        ...(image ? { image, imageType: 'image/jpeg' } : {}),
      });
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const themeColumns = useMemo<ColumnDef<MediaTheme>[]>(() => [
    {
      accessorKey: 'name',
      header: '主题名称',
      cell: ({ row }) => (
        <span className="block max-w-72 truncate font-medium">{row.original.name}</span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'intro',
      header: '简介',
      cell: ({ row }) => row.original.intro ? (
        <span className="block max-w-96 truncate text-xs text-muted-foreground">{row.original.intro}</span>
      ) : null,
    },
    ...langCols<MediaTheme>(
      (v) => !!v.name,
      (v) => !!v.name_en,
         (v) => !!v.name_ja,
    ),
  ], []);

  const themeRowActions = useMemo(() => function actions(t: MediaTheme) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setThemeEditing(t);
          setThemeEDraft({
            name: t.name || '', name_en: t.name_en || '', name_ja: t.name_ja || '',
            intro: t.intro || '', intro_en: t.intro_en || '', intro_ja: t.intro_ja || '',
          });
        }}>
          编辑
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setThemeDeleting(t)}>
          删除
        </Button>
      </>
    );
  }, []);

  const columns = useMemo<ColumnDef<MediaEntry>[]>(() => [
    {
      accessorKey: 'theme',
      header: '主题',
      cell: ({ row }) => {
        const n = themeName(row.original.theme);
        return n ? (
          <span className="block max-w-40 truncate text-xs text-muted-foreground">{n}</span>
        ) : null;
      },
    },
    {
      accessorKey: 'year',
      header: '年份',
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">{row.original.year}</Badge>
      ),
    },
    {
      id: 'img',
      header: '配图',
      cell: ({ row }) => row.original.img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.original.img} alt="" loading="lazy" className="w-16 rounded-sm object-cover aspect-video bg-muted" />
      ) : null,
    },
    {
      accessorKey: 'title',
      header: '标题',
      cell: ({ row }) => (
        <span className="block max-w-96 truncate font-medium">{row.original.title}</span>
      ),
      enableHiding: false,
    },
    ...langCols<MediaEntry>(
      (v) => !!v.title,
      (v) => !!(v.title_en && v.desc_en),
         (v) => !!(v.title_ja && v.desc_ja),
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [themes]);

  const rowActions = useMemo(() => function actions(v: MediaEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(v);
          setEDraft({
            theme: v.theme || '',
            year: v.year || '', title: v.title || '', desc: v.desc || '',
            url: v.url || '', caption: v.caption || '', image: '',
            year_en: v.year_en || '', year_ja: v.year_ja || '', title_en: v.title_en || '', title_ja: v.title_ja || '', desc_en: v.desc_en || '', desc_ja: v.desc_ja || '',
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
    <div className="grid gap-8">
      <div className="grid gap-3">
        <h3 className="text-sm font-medium text-muted-foreground">主题（拖拽排序 = 页面分组顺序）</h3>
        {themesLoading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : (
          <AdminDataTable
            col="mediathemes"
            data={themes}
            columns={themeColumns}
            columnLabels={{ name: '主题名称', intro: '简介', ...LANG_COL_LABELS }}
            searchText={(t) => `${t.name} ${t.intro || ''}`}
            searchPlaceholder="搜索主题…"
            rowActions={themeRowActions}
            onChanged={refreshThemes}
            toolbarExtra={
              <Button size="sm" onClick={() => setThemeAddOpen(true)}>
                <Plus data-icon="inline-start" /> 添加主题
              </Button>
            }
          />
        )}
      </div>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium text-muted-foreground">报道条目</h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : (
          <AdminDataTable
            col="media"
            data={items}
            columns={columns}
            columnLabels={{ theme: '主题', year: '年份', img: '配图', title: '标题', ...LANG_COL_LABELS }}
            searchText={(v) => `${v.title} ${v.desc} ${v.year} ${themeName(v.theme)}`}
            searchPlaceholder="搜索标题或描述…"
            rowActions={rowActions}
            onChanged={refresh}
            toolbarExtra={
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus data-icon="inline-start" /> 添加报道
              </Button>
            }
          />
        )}
      </div>

      {/* 主题弹窗 */}
      <Dialog open={themeAddOpen} onOpenChange={setThemeAddOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>添加主题</DialogTitle></DialogHeader>
          <ThemeFields draft={themeDraft} setDraft={setThemeDraft} idPrefix="t-add" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setThemeAddOpen(false)}>取消</Button>
            <Button onClick={addTheme} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!themeEditing} onOpenChange={(o) => !o && setThemeEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>编辑主题</DialogTitle></DialogHeader>
          <ThemeFields draft={themeEDraft} setDraft={setThemeEDraft} idPrefix="t-edit" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setThemeEditing(null)}>取消</Button>
            <Button onClick={saveTheme} disabled={busy}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!themeDeleting} onOpenChange={(o) => !o && setThemeDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除主题</AlertDialogTitle>
            <AlertDialogDescription>
              将删除主题「{themeDeleting?.name}」。该主题下的报道条目不会被删除，但会变为「无主题」。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!themeDeleting) return;
              try {
                await api({ op: 'del', col: 'mediathemes', key: themeDeleting.key });
                toast.success('已删除');
                setThemeDeleting(null);
                refreshThemes();
              } catch (e) { toast.error((e as Error).message); }
            }}>
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 条目弹窗 */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>添加报道</DialogTitle></DialogHeader>
          <MediaFields draft={draft} setDraft={setDraft} idPrefix="m-add" themes={themes} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>取消</Button>
            <Button onClick={add} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>编辑报道</DialogTitle></DialogHeader>
          <MediaFields draft={eDraft} setDraft={setEDraft} idPrefix="m-edit" current={editing?.img} themes={themes} />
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
                await api({ op: 'del', col: 'media', key: deleting.key });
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
