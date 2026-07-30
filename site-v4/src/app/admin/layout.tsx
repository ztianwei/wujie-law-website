import type { Metadata } from 'next';
import { Toaster } from '@/components/ui/sonner';
import ThemeProvider from '@/components/admin/ThemeProvider';
import '../globals.css';

export const metadata: Metadata = {
  title: '内容管理 — 武婕律师',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>
          {children}
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
