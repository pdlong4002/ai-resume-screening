import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Ghép class Tailwind; class sau thắng class trước khi trùng nhóm (`cn('px-4', 'px-2')` → `px-2`).
 * Khai báo các token riêng của U1 để tailwind-merge không nhầm `text-title` (cỡ chữ) với `text-ink` (màu).
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['title'],
      radius: ['chip', 'control', 'card'],
      shadow: ['card', 'popover'],
    },
  },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
