'use client';

/* 用户提交收件箱：type='consult' 为「咨询预约」板块（预约法律咨询表单），
 * type='question' 为「客户提问」板块（在线提问表单），共用 consults 集合按类型过滤。
 * 客户提问支持「收录为问答」：预填问题打开问答表单，补全回答后直接进在线问答。 */
import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { api, useCol, QA_CATS, CAT_EN_MAP, type ConsultEntry, type QaEntry } from '@/lib/admin';
import { AdminDataTable } from './AdminDataTable';
import { QaFields, emptyQaDraft, type QaDraft } from './QaPanel';

const fmtTime = (ts: string) => {
  try {
    return new Date(ts).toLocaleString('zh-CN', { dateStyle: 'short', timeStyle: 'short' });
  } catch { return ts; }
};

export default function ConsultsPanel({ type = 'consult' }: { type?: 'consult' | 'question' }) {
  const { items: all, loading, refresh } = useCol<ConsultEntry>('consults');
  const items = all.filter((v) => (v.type || 'consult') === type);
  const isQuestion = type === 'question';
  /* 「收录为问答」的分类选项来自现有问答数据 */
  const { items: qaItems } = useCol<QaEntry>('qa');
  const catOptions = [...QA_CATS, ...qaItems.map((i) => i.cat)];
  const catEnOptions = [...Object.values(CAT_EN_MAP), ...qaItems.map((i) => i.cat_en || '')];

  const [viewing, setViewing] = useState<ConsultEntry | null>(null);
  const [deleting, setDeleting] = useState<ConsultEntry | null>(null);
  const [collecting, setCollecting] = useState<ConsultEntry | null>(null);
  const [qaDraft, setQaDraft] = useState<QaDraft>(emptyQaDraft);
  const [busy, setBusy] = useState(false);

  const setRead = async (v: ConsultEntry, read: boolean, silent = false) => {
    try {
      await api({ op: 'update', col: 'consults', key: v.key, fields: { read } });
      if (!silent) toast.success(read ? '已标记为已读' : '已标记为未读');
      refresh();
    } catch (e) {
      if (!silent) toast.error((e as Error).message);
    }
  };

  const view = (v: ConsultEntry) => {
    setViewing(v);
    if (!v.read) setRead(v, true, true);
  };

  const collect = (v: ConsultEntry) => {
    setQaDraft({ ...emptyQaDraft, q: v.msg });
    setCollecting(v);
  };

  const saveCollect = async () => {
    if (!collecting) return;
    if (!qaDraft.q.trim() || !qaDraft.a.trim()) return toast.error('请填写问题和回答');
    setBusy(true);
    try {
      await api({ op: 'add', col: 'qa', ...qaDraft });
      toast.success('已收录到在线问答');
      if (!collecting.read) setRead(collecting, true, true);
      setCollecting(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setBusy(false); }
  };

  const columns = useMemo<ColumnDef<ConsultEntry>[]>(() => [
    {
      accessorKey: 'ts',
      header: '时间',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">{fmtTime(row.original.ts)}</span>
      ),
    },
    {
      accessorKey: 'name',
      header: '称呼',
      cell: ({ row }) => <span className={row.original.read ? '' : 'font-semibold'}>{row.original.name || '—'}</span>,
    },
    {
      accessorKey: 'contact',
      header: '联系方式',
      cell: ({ row }) => <span className="whitespace-nowrap">{row.original.contact || '—'}</span>,
    },
    {
      accessorKey: 'msg',
      header: isQuestion ? '问题内容' : '咨询内容',
      cell: ({ row }) => (
        <button
          className="block max-w-96 cursor-pointer truncate text-left hover:underline"
          onClick={() => view(row.original)}
        >
          {row.original.msg}
        </button>
      ),
      enableHiding: false,
    },
    {
      id: 'read',
      header: '状态',
      cell: ({ row }) => row.original.read
        ? <span className="text-xs text-muted-foreground">已读</span>
        : <Badge className="px-1.5">未读</Badge>,
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [isQuestion]);

  const rowActions = useMemo(() => function actions(v: ConsultEntry) {
    return (
      <>
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => view(v)}>查看</Button>
        {isQuestion && (
          <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => collect(v)}>收录为问答</Button>
        )}
        <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setRead(v, !v.read)}>
          {v.read ? '标记未读' : '标记已读'}
        </Button>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-destructive hover:text-destructive" onClick={() => setDeleting(v)}>
          删除
        </Button>
      </>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isQuestion]);

  return (
    <div className="grid gap-4">
      {loading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : (
        <AdminDataTable
          col="consults"
          data={items}
          columns={columns}
          columnLabels={{
            ts: '时间', name: '称呼', contact: '联系方式',
            msg: isQuestion ? '问题内容' : '咨询内容', read: '状态',
          }}
          searchText={(v) => `${v.name} ${v.contact} ${v.msg}`}
          searchPlaceholder="搜索称呼、联系方式或内容…"
          rowActions={rowActions}
          onChanged={refresh}
          draggable={false}
        />
      )}

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{isQuestion ? '用户提问' : '预约法律咨询'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 text-sm">
            <div className="flex gap-6 text-muted-foreground">
              <span>{viewing && fmtTime(viewing.ts)}</span>
              <span>{viewing?.name || '未留称呼'}</span>
              <span>{viewing?.contact || '未留联系方式'}</span>
            </div>
            <p className="whitespace-pre-wrap rounded-md border bg-muted/30 p-3 leading-relaxed">
              {viewing?.msg}
            </p>
          </div>
          <DialogFooter>
            {isQuestion && viewing && (
              <Button variant="secondary" onClick={() => { const v = viewing; setViewing(null); collect(v); }}>
                收录为问答
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewing(null)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!collecting} onOpenChange={(o) => !o && setCollecting(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>收录为问答</DialogTitle></DialogHeader>
          <QaFields
            draft={qaDraft}
            setDraft={setQaDraft}
            idPrefix="collect"
            catOptions={catOptions}
            catEnOptions={catEnOptions}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCollecting(null)}>取消</Button>
            <Button onClick={saveCollect} disabled={busy}>收录</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription className="line-clamp-2">
              将删除来自「{deleting?.name || deleting?.contact || '匿名'}」的提交，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!deleting) return;
              try {
                await api({ op: 'del', col: 'consults', key: deleting.key });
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
