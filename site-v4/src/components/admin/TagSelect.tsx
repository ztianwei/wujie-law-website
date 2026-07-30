'use client';

/* 可输入的分类选择框（combobox）：从现有标签中选择，或输入新建 */
import { useMemo, useState } from 'react';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export default function TagSelect({
  value, onChange, options, placeholder = '选择或输入分类…',
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const distinct = useMemo(
    () => Array.from(new Set(options.filter(Boolean))),
    [options],
  );
  const trimmed = query.trim();
  const canCreate = trimmed && !distinct.some((o) => o === trimmed);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQuery('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {value || <span className="text-muted-foreground">{placeholder}</span>}
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput
            placeholder="输入以搜索或新建…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>输入内容后回车新建分类</CommandEmpty>
            <CommandGroup>
              {distinct.map((o) => (
                <CommandItem key={o} value={o} onSelect={() => pick(o)}>
                  <Check className={cn('mr-1 size-4', value === o ? 'opacity-100' : 'opacity-0')} />
                  {o}
                </CommandItem>
              ))}
              {canCreate && (
                <CommandItem value={`__create__${trimmed}`} onSelect={() => pick(trimmed)}>
                  <Plus className="mr-1 size-4" />
                  新建「{trimmed}」
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
