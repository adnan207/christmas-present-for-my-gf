import { cva, type VariantProps } from 'class-variance-authority';
import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

const buttonVariants = cva(
  'pressable hover-lift inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent)] text-[var(--accent-ink)] border border-transparent shadow-sm',
        spruce:
          'bg-[var(--primary)] text-[var(--primary-ink)] border border-transparent shadow-sm',
        outline:
          'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-strong)]',
        ghost:
          'bg-transparent text-[var(--ink)] border border-transparent hover:bg-[var(--surface-muted)]',
        chip:
          'bg-[var(--surface-muted)] text-[var(--ink)] border border-[var(--border)]',
      },
      size: {
        md: 'min-h-11 px-4 py-2.5 text-sm rounded-xl',
        lg: 'min-h-12 px-6 py-3 text-base rounded-2xl',
        icon: 'min-h-11 min-w-11 p-2.5 rounded-xl',
        pill: 'min-h-11 px-4 py-2 text-sm rounded-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
