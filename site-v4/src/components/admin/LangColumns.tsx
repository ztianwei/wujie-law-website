'use client';

/* 多语言编辑表单的布局：中文 / English / 日本語。
 * 编辑区够宽时三栏并排，语言名作为栏头放在框外；
 * 编辑区宽度不足（按容器实际宽度判断，而非视口——侧栏展开/折叠也会影响）时切成 Tab，
 * 一次只看一种语言。两种布局只挂载其一，避免字段 id 重复。
 * 各面板只需把字段按语言塞进 zh / en / ja 三个槽位。 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/* 三栏并排所需的最小容器宽度（px）：每栏约 320px 才放得下分类下拉和整行标题 */
const MIN_WIDE = 960;

/* 用 ResizeObserver 量容器自身宽度；首帧按宽屏渲染，挂载后立刻纠正 */
function useWide(ref: React.RefObject<HTMLDivElement | null>) {
  const [wide, setWide] = useState(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWide(el.getBoundingClientRect().width >= MIN_WIDE);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return wide;
}

const LANGS = [['zh', '中文'], ['en', 'English'], ['ja', '日本語']] as const;

export default function LangColumns({ zh, en, ja, hint }: {
  zh: ReactNode;
  en: ReactNode;
  ja: ReactNode;
  hint?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useWide(ref);
  const slots = { zh, en, ja };
  return (
    <div ref={ref} className="grid gap-3">
      {wide ? (
        /* 各栏内部是 flex 列：三栏内容长度不同，grid 的 stretch 会把 label 行拉高、上下错位 */
        <div className="grid grid-cols-3 gap-4">
          {LANGS.map(([k, name]) => (
            <div key={k} className="flex flex-col gap-2">
              <div className="text-sm font-medium">{name}</div>
              <div className="flex flex-1 flex-col gap-3 rounded-lg border bg-muted/30 p-3">{slots[k]}</div>
            </div>
          ))}
        </div>
      ) : (
        <Tabs defaultValue="zh">
          <TabsList>
            {LANGS.map(([k, name]) => <TabsTrigger key={k} value={k}>{name}</TabsTrigger>)}
          </TabsList>
          {LANGS.map(([k]) => (
            <TabsContent key={k} value={k}>
              <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3">{slots[k]}</div>
            </TabsContent>
          ))}
        </Tabs>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
