'use client';

/* 可预览的图片选择器：显示当前/新选图片，点击更换，未选时虚线占位。
 * 视频封面用默认竖版 3:4，媒体配图传 aspectClass="aspect-video" 横版。 */
import { useRef } from 'react';
import { ImageUp, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { compressImage } from '@/lib/admin';

export default function CoverPicker({
  current, image, onChange, aspectClass = 'aspect-[3/4]', widthClass = 'w-32',
}: {
  current?: string;
  image: string;
  onChange: (d: string) => void;
  aspectClass?: string;
  widthClass?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = image || current;
  return (
    <div className="flex items-end gap-3">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`group relative shrink-0 overflow-hidden rounded-lg border transition-colors ${widthClass} ${aspectClass} ${
          shown ? 'border-border' : 'border-dashed border-muted-foreground/40 hover:border-muted-foreground'
        }`}
      >
        {shown ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shown} alt="图片预览" className="size-full object-cover" />
            <span className="absolute inset-0 hidden items-center justify-center gap-1.5 bg-black/55 text-xs text-white group-hover:flex">
              <ImageUp className="size-4" /> 更换图片
            </span>
            {image && (
              <span className="absolute top-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                新图片
              </span>
            )}
          </>
        ) : (
          <span className="flex size-full flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ImageUp className="size-5" />
            点击上传图片
          </span>
        )}
      </button>
      {image && current && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>
          <Undo2 /> 撤销更换
        </Button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try { onChange(await compressImage(f)); } catch { toast.error('图片读取失败'); }
        }}
      />
    </div>
  );
}
