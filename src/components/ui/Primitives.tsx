import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/formatters';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-teal-700 text-white hover:bg-teal-800 border-transparent',
  secondary: 'bg-navy-800 text-white hover:bg-navy-700 border-transparent',
  outline: 'bg-surface text-navy-800 border-border hover:bg-subtle',
  danger: 'bg-critical text-white hover:bg-critical-800 border-transparent',
  ghost: 'bg-transparent text-navy-800 border-transparent hover:bg-slate-100',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'outline',
  size = 'md',
  className,
  children,
  ...rest
}) => (
  <button
    className={cn(
      'inline-flex items-center justify-center gap-1.5 rounded border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/50 disabled:cursor-not-allowed disabled:opacity-50',
      size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-xs',
      BTN_VARIANTS[variant],
      className,
    )}
    {...rest}
  >
    {children}
  </button>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <div className={cn('rounded-md border border-border bg-surface', className)}>{children}</div>
);

export const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, actions, className }) => (
  <div
    className={cn(
      'flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5',
      className,
    )}
  >
    <div>
      <h2 className="text-sm font-semibold text-navy-800">{title}</h2>
      {subtitle && <p className="text-[11px] text-mutedText">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...rest }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-8 w-full rounded border border-border bg-surface px-2.5 text-xs text-navy-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:bg-slate-50',
      className,
    )}
    {...rest}
  />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...rest }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-8 rounded border border-border bg-surface px-2.5 text-xs text-navy-800 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:bg-slate-50',
      className,
    )}
    {...rest}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...rest }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded border border-border bg-surface p-2.5 text-xs text-navy-800 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20',
      className,
    )}
    {...rest}
  />
));
Textarea.displayName = 'Textarea';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalDialog: React.FC<ModalProps> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-xl',
}) => (
  <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-navy-900/45" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[94vw] -translate-x-1/2 -translate-y-1/2 rounded-md border border-border bg-surface shadow-lg focus:outline-none max-h-[90vh] flex flex-col',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between border-b border-border px-4 py-3">
          <div>
            <DialogPrimitive.Title className="text-sm font-semibold text-navy-800">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="mt-0.5 text-xs text-mutedText">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            aria-label="Close dialog"
            className="rounded p-1 text-mutedText hover:bg-slate-100 hover:text-navy-800"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

export const SlideDrawer: React.FC<ModalProps> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-2xl',
}) => (
  <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-navy-900/40" />
      <DialogPrimitive.Content
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface shadow-xl focus:outline-none',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between border-b border-border px-4 py-3">
          <div>
            <DialogPrimitive.Title className="text-sm font-semibold text-navy-800">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="mt-0.5 text-xs text-mutedText">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            aria-label="Close drawer"
            className="rounded p-1 text-mutedText hover:bg-slate-100 hover:text-navy-800"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);
