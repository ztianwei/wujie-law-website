/* 内容列表通用「语言状态」列：中文 / 英文 / 日文 三列，有对应语言内容显示国旗，否则留空 */
import type { ColumnDef } from '@tanstack/react-table';

export const LANG_COL_LABELS = { lang_zh: '中文', lang_en: '英文', lang_ja: '日文' };

export function langCols<T>(
  hasZh: (v: T) => boolean,
  hasEn: (v: T) => boolean,
  hasJa?: (v: T) => boolean,
): ColumnDef<T>[] {
  const cell = (has: boolean, flag: string) =>
    has ? <span className="text-base leading-none">{flag}</span> : null;
  return [
    {
      id: 'lang_zh',
      header: '中文',
      cell: ({ row }) => cell(hasZh(row.original), '🇨🇳'),
    },
    {
      id: 'lang_en',
      header: '英文',
      cell: ({ row }) => cell(hasEn(row.original), '🇺🇸'),
    },
    {
      id: 'lang_ja',
      header: '日文',
      cell: ({ row }) => cell(hasJa ? hasJa(row.original) : false, '🇯🇵'),
    },
  ];
}
