'use client';

/* 文章正文富文本编辑器（Tiptap v3）。
 * 产出 HTML 存库，服务端 sanitizeArticleHtml 再按白名单过滤一次，
 * 所以这里只放「站点排版支持的」功能：标题 / 强调 / 列表 / 引用 / 链接 / 图片 / 分隔线。
 * 受控方式：仅用初始 value 建立文档，之后通过 onChange 回传；父组件不要用 value 反向覆盖。 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, Heading2, Heading3,
  List, ListOrdered, Quote, Minus, Link as LinkIcon, Unlink, ImagePlus, Undo2, Redo2, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export interface RichEditorProps {
  value: string;
  onChange: (html: string) => void;
  /* 上传图片文件，返回可访问的 URL；抛错则提示 */
  uploadImage: (file: File) => Promise<string>;
  placeholder?: string;
  className?: string;
}

function ToolBtn({ active, disabled, onClick, title, children }: {
  active?: boolean; disabled?: boolean; onClick: () => void; title: string; children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={active ? 'secondary' : 'ghost'}
      size="icon-sm"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} /* 不抢编辑器焦点 */
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function LinkButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState('');
  const isActive = editor.isActive('link');
  const apply = () => {
    const url = href.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      const normalized = /^(https?:|mailto:|\/)/i.test(url) ? url : `https://${url}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run();
    }
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={(o) => {
      setOpen(o);
      if (o) setHref((editor.getAttributes('link').href as string) || '');
    }}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant={isActive ? 'secondary' : 'ghost'}
          size="icon-sm"
          title="链接"
          aria-label="链接"
          onMouseDown={(e) => e.preventDefault()}
        >
          <LinkIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="start">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); apply(); }}
        >
          <Input
            autoFocus
            placeholder="https://…（留空则移除链接）"
            value={href}
            onChange={(e) => setHref(e.target.value)}
          />
          <Button type="submit" size="sm">确定</Button>
          {isActive && (
            <Button type="button" size="icon-sm" variant="ghost" title="移除链接" onClick={() => { setHref(''); apply(); }}>
              <Unlink />
            </Button>
          )}
        </form>
      </PopoverContent>
    </Popover>
  );
}

export default function RichEditor({ value, onChange, uploadImage, placeholder, className }: RichEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  /* onChange 可能每次渲染都是新函数，用 ref 避免 editor 重建 */
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  const uploadRef = useRef(uploadImage);
  useEffect(() => { uploadRef.current = uploadImage; }, [uploadImage]);
  /* editorProps 的回调在 useEditor 内部创建时拿不到 editor 实例，经 ref 取 */
  const editorRef = useRef<Editor | null>(null);

  const insertFiles = useCallback(async (ed: Editor, files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return false;
    setUploading(true);
    try {
      for (const f of images) {
        const url = await uploadRef.current(f);
        ed.chain().focus().setImage({ src: url, alt: f.name.replace(/\.[^.]+$/, '') }).run();
      }
    } catch (e) {
      toast.error((e as Error).message || '图片上传失败');
    } finally {
      setUploading(false);
    }
    return true;
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    /* v3 默认不随事务重渲染，工具栏高亮状态会不更新 */
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } },
        /* 站点排版不支持代码块，粘贴时也不要生成 */
        codeBlock: false,
        code: false,
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: placeholder || '在此输入正文…' }),
    ],
    content: value || '',
    editorProps: {
      attributes: { class: 'rte-content' },
      /* 粘贴/拖入图片文件 → 上传后插入；其余交给默认处理（保留 HTML 格式） */
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files || []);
        if (files.some((f) => f.type.startsWith('image/'))) {
          event.preventDefault();
          void insertFiles(editorRef.current!, files);
          return true;
        }
        return false;
      },
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files || []);
        if (files.some((f) => f.type.startsWith('image/'))) {
          event.preventDefault();
          void insertFiles(editorRef.current!, files);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChangeRef.current(ed.isEmpty ? '' : ed.getHTML());
    },
  });

  useEffect(() => { editorRef.current = editor; }, [editor]);

  if (!editor) {
    return <div className={cn('rte min-h-64 animate-pulse rounded-lg border bg-muted/30', className)} />;
  }

  const pickImage = () => fileRef.current?.click();

  return (
    <div className={cn('rte rounded-lg border bg-background', className)}>
      <div className="rte-toolbar flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5">
        <ToolBtn title="撤销" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}><Undo2 /></ToolBtn>
        <ToolBtn title="重做" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}><Redo2 /></ToolBtn>
        <Separator orientation="vertical" className="mx-1 h-5!" />
        <ToolBtn title="小标题" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 /></ToolBtn>
        <ToolBtn title="次级标题" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 /></ToolBtn>
        <Separator orientation="vertical" className="mx-1 h-5!" />
        <ToolBtn title="加粗" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></ToolBtn>
        <ToolBtn title="斜体" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></ToolBtn>
        <ToolBtn title="下划线" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon /></ToolBtn>
        <ToolBtn title="删除线" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough /></ToolBtn>
        <Separator orientation="vertical" className="mx-1 h-5!" />
        <ToolBtn title="无序列表" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List /></ToolBtn>
        <ToolBtn title="有序列表" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered /></ToolBtn>
        <ToolBtn title="引用" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote /></ToolBtn>
        <ToolBtn title="分隔线" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus /></ToolBtn>
        <Separator orientation="vertical" className="mx-1 h-5!" />
        <LinkButton editor={editor} />
        <ToolBtn title="插入图片" onClick={pickImage} disabled={uploading}>
          {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </ToolBtn>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = '';
            if (files.length) void insertFiles(editor, files);
          }}
        />
        <span className="ml-auto text-xs text-muted-foreground">
          {uploading ? '图片上传中…' : '支持直接粘贴图文，可拖入图片'}
        </span>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
