'use client';

/* 法律视界板块：分享文本添加 + dashboard-01 风格数据表（拖拽排序/多选/分页） */
import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { api, useCol, type VideoEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import { langCols, LANG_COL_LABELS } from './langCols';
import CoverPicker from './CoverPicker';

/* 视频板块预置项 */
const VIDEO_SECTIONS = ['专业内容', '律师感悟'];

function SectionSelect({ value, onChange, idPrefix }: {
  value: string;
  onChange: (v: string) => void;
  idPrefix: string;
}) {
  return (
    <RadioGroup value={value} onValueChange={onChange} className="flex gap-6">
      {VIDEO_SECTIONS.map((s) => (
        <div key={s} className="flex items-center gap-2">
          <RadioGroupItem value={s} id={`${idPrefix}-sec-${s}`} />
          <Label htmlFor={`${idPrefix}-sec-${s}`} className="font-normal">{s}</Label>
        </div>
      ))}
    </RadioGroup>
  );
}

export default function VideosPanel() {
  const { items, loading, refresh } = useCol<VideoEntry>('videos');
  const [addOpen, setAddOpen] = useState(false);
  const [share, setShare] = useState('');
  const [title, setTitle] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleJa, setTitleJa] = useState('');
  const [section, setSection] = useState(VIDEO_SECTIONS[0]);
  const [wxHref, setWxHref] = useState('');
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<VideoEntry | null>(null);
  const [eTitle, setETitle] = useState('');
  const [eTitleEn, setETitleEn] = useState('');
  const [eTitleJa, setETitleJa] = useState('');
  const [eSection, setESection] = useState(VIDEO_SECTIONS[0]);
  const [eHref, setEHref] = useState('');
  const [eWxHref, setEWxHref] = useState('');
  const [eImage, setEImage] = useState('');
  const [deleting, setDeleting] = useState<VideoEntry | null>(null);

  const add = async () => {
    if (!share.trim()) return toast.error('请粘贴抖音分享文本');
    if (!image) return toast.error('请选择封面图片');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'videos', shareText: share, title, title_en: titleEn, title_ja: titleJa, section, wx_href: wxHref, image, imageType: 'image/jpeg' });
      toast.success('已添加，页面即刻生效');
      setShare(''); setTitle(''); setTitleEn(''); setTitleJa(''); setSection(VIDEO_SECTIONS[0]); setWxHref(''); setImage('');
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
      const payload: Record<string, unknown> = {
        op: 'update', col: 'videos', key: editing.key,
        fields: { title: eTitle, title_en: eTitleEn, title_ja: eTitleJa, href: eHref, wx_href: eWxHref, section: eSection },
      };
      if (eImage) { payload.image = eImage; payload.imageType = 'image/jpeg'; }
      await api(payload);
      toast.success('已保存');
      setEditing(null);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<VideoEntry>[]>(() => [
    {
      id: 'cover',
      header: '封面',
      cell: ({ row }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.original.cover} alt="" loading="lazy" className="w-9 rounded-sm object-cover aspect-[3/4] bg-muted" />
      ),
    },
    {
      accessorKey: 'title',
      header: '标题',
      cell: ({ row }) => (
        <span className="font-medium">{row.original.title || '（无标题）'}</span>
      ),
      enableHiding: false,
    },
    {
      accessorKey: 'section',
      header: '板块',
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">
          {row.original.section || '专业内容'}
        </Badge>
      ),
    },
    {
      accessorKey: 'href',
      header: '跳转链接',
      cell: ({ row }) => (
        <span className="block max-w-72 truncate text-xs text-muted-foreground">{row.original.href}</span>
      ),
    },
    {
      accessorKey: 'wx_href',
      header: '视频号',
      cell: ({ row }) => row.original.wx_href
        ? <Badge variant="outline" className="px-1.5 text-muted-foreground">已填</Badge>
        : <span className="text-xs text-muted-foreground">—</span>,
    },
    ...langCols<VideoEntry>(
      (v) => !!v.title,
      (v) => !!v.title_en,
      (v) => !!v.title_ja,
    ),
  ], []);

  const rowActions = useMemo(() => function actions(v: VideoEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
          setEditing(v); setETitle(v.title); setETitleEn(v.title_en || ''); setETitleJa(v.title_ja || ''); setESection(v.section || VIDEO_SECTIONS[0]); setEHref(v.href); setEWxHref(v.wx_href || ''); setEImage('');
        }}>
          编辑
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={async () => {
          try {
            await api({ op: 'move', col: 'videos', key: v.key, dir: 'top' });
            toast.success('已置顶');
            refresh();
          } catch (e) { toast.error((e as Error).message); }
        }}>
          置顶
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setDeleting(v)}>
          删除
        </Button>
      </>
    );
  }, [refresh]);

  return (
    <div className="grid gap-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="videos"
          data={items}
          columns={columns}
          columnLabels={{ cover: '封面', title: '标题', section: '板块', href: '跳转链接', wx_href: '视频号', ...LANG_COL_LABELS }}
          searchText={(v) => `${v.title} ${v.section || ''} ${v.href}`}
          searchPlaceholder="搜索标题或链接…"
          rowActions={rowActions}
          onChanged={refresh}
          toolbarExtra={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus data-icon="inline-start" /> 添加视频
            </Button>
          }
        />
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>添加视频</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="v-share">抖音分享文本（App 里「分享 → 复制链接」后整段粘贴）</Label>
              <Textarea
                id="v-share"
                value={share}
                onChange={(e) => setShare(e.target.value)}
                placeholder="例：8.88 复制打开抖音，看看【武婕律师的作品】标题…… https://v.douyin.com/xxxx/"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="v-title">标题（留空则自动解析）</Label>
                <Input id="v-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-title-en">Title (English)</Label>
                <Input id="v-title-en" placeholder="Appears on the English site once filled" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="v-title-ja">タイトル（日本語）</Label>
                <Input id="v-title-ja" placeholder="入力すると日本語版に表示されます" value={titleJa} onChange={(e) => setTitleJa(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>板块</Label>
              <SectionSelect value={section} onChange={setSection} idPrefix="v-add" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-wx">微信视频号链接（可选）</Label>
              <Input id="v-wx" placeholder="微信内打开时跳视频号，其他环境仍跳抖音" value={wxHref} onChange={(e) => setWxHref(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>封面图片（竖版）</Label>
              <CoverPicker image={image} onChange={setImage} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>取消</Button>
            <Button onClick={add} disabled={busy}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>编辑视频</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="ve-title">标题（中文）</Label>
                <Input id="ve-title" value={eTitle} onChange={(e) => setETitle(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ve-title-en">Title (English)</Label>
                <Input id="ve-title-en" placeholder="Appears on the English site once filled" value={eTitleEn} onChange={(e) => setETitleEn(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="ve-title-ja">タイトル（日本語）</Label>
                <Input id="ve-title-ja" placeholder="入力すると日本語版に表示されます" value={eTitleJa} onChange={(e) => setETitleJa(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ve-href">抖音链接</Label>
              <Input id="ve-href" value={eHref} onChange={(e) => setEHref(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ve-wx">微信视频号链接（可选）</Label>
              <Input id="ve-wx" placeholder="微信内打开时跳视频号，其他环境仍跳抖音" value={eWxHref} onChange={(e) => setEWxHref(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>板块</Label>
              <SectionSelect value={eSection} onChange={setESection} idPrefix="v-edit" />
            </div>
            <div className="grid gap-2">
              <Label>封面</Label>
              <CoverPicker current={editing?.cover} image={eImage} onChange={setEImage} />
            </div>
          </div>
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
              将删除「{deleting?.title || deleting?.key}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'videos', key: deleting.key });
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
