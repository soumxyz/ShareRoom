import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { AnimatePresence, motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type GlassMaterial = 'regular' | 'tinted' | 'clear';

export function getLiquidGlassClasses(
  material: GlassMaterial = 'regular',
  interactive = true,
  transitionMode: 'all' | 'colors' = 'all'
) {
  return cn(
    'relative overflow-hidden isolate rounded-full',
    'backdrop-blur-md backdrop-saturate-[160%]',
    'border',
    transitionMode === 'all' ? 'transition-all duration-200' : 'transition-colors duration-200',
    'shadow-[inset_0_1px_1px_rgba(255,255,255,0.32),inset_0_-1px_1px_rgba(255,255,255,0.06),0_16px_40px_-10px_rgba(0,0,0,0.45)]',
    'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-b before:from-white/[0.10] before:via-transparent before:to-white/[0.03]',
    material === 'tinted'
      ? cn(
          'bg-white/[0.08] border-white/25 text-white',
          interactive && 'hover:bg-white/[0.14] hover:border-white/35 active:scale-[0.98]'
        )
      : material === 'clear'
        ? cn(
            'bg-white/[0.02] border-white/[0.18] text-white',
            interactive && 'hover:bg-white/[0.07] hover:border-white/30 active:scale-[0.98]'
          )
        : cn(
            'bg-white/[0.03] border-white/[0.18] text-white',
            interactive && 'hover:bg-white/[0.07] hover:border-white/25 active:scale-[0.98]'
          )
  );
}

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  material?: GlassMaterial;
  asChild?: boolean;
}

/**
 * Apple Liquid Glass inspired button supporting regular and tinted glass materials.
 */
export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, material = 'regular', asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';

    return (
      <Comp
        ref={ref}
        className={cn(
          getLiquidGlassClasses(material, !props.disabled),
          'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
          'disabled:pointer-events-none disabled:opacity-40 cursor-pointer select-none',
          className
        )}
        {...props}
      >
        {children}
      </Comp>
    );
  }
);
GlassButton.displayName = 'GlassButton';

export interface GlassButtonGroupProps
  extends React.HTMLAttributes<HTMLDivElement> {
  material?: GlassMaterial;
}

/**
 * Liquid Glass pill container for grouping icon/label action items.
 */
export const GlassButtonGroup = React.forwardRef<
  HTMLDivElement,
  GlassButtonGroupProps
>(({ className, material = 'clear', children, ...props }, ref) => (
  <div
    ref={ref}
    role="group"
    className={cn(
      getLiquidGlassClasses(material, false),
      'inline-flex items-center h-10 p-0.5 hover:scale-[1.03] active:scale-[0.97] hover:bg-white/[0.08] hover:border-white/30 transition-all duration-200',
      className
    )}
    {...props}
  >
    {children}
  </div>
));
GlassButtonGroup.displayName = 'GlassButtonGroup';

export interface GlassButtonGroupItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  reveal?: string;
  asChild?: boolean;
}

/**
 * Action item inside a GlassButtonGroup that reveals its label on hover or focus.
 */
export const GlassButtonGroupItem = React.forwardRef<
  HTMLButtonElement,
  GlassButtonGroupItemProps
>(({ className, reveal, asChild = false, children, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (props.type ?? 'button')}
      className={cn(
        'group/glass relative z-10 inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-sm font-medium text-white/90 hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 cursor-pointer select-none transition-colors duration-200',
        className
      )}
      {...props}
    >
      <span className="inline-flex items-center justify-center shrink-0">
        {children}
      </span>
      {reveal && (
        <span
          className="grid grid-cols-[0fr] opacity-0 ml-0 transition-[grid-template-columns,opacity,margin] duration-200 ease-out group-hover/glass:grid-cols-[1fr] group-hover/glass:opacity-100 group-hover/glass:ml-1.5 group-focus-visible/glass:grid-cols-[1fr] group-focus-visible/glass:opacity-100 group-focus-visible/glass:ml-1.5"
        >
          <span className="overflow-hidden whitespace-nowrap pr-0.5">
            {reveal}
          </span>
        </span>
      )}
    </Comp>
  );
});
GlassButtonGroupItem.displayName = 'GlassButtonGroupItem';

type ActionStatus = 'idle' | 'pending' | 'success';

export interface GlassActionButtonProps<T = unknown>
  extends Omit<HTMLMotionProps<'button'>, 'onClick' | 'children'> {
  material?: GlassMaterial;
  pendingLabel?: React.ReactNode;
  successLabel?: React.ReactNode;
  onAction?: () => Promise<T> | T;
  onSuccessComplete?: (result: T) => void;
  minPendingMs?: number;
  successDurationMs?: number;
  children?: React.ReactNode;
}

/**
 * Liquid Glass button that animates through idle, pending, and success states for an async action.
 */
export function GlassActionButton<T = unknown>({
  className,
  material = 'tinted',
  pendingLabel = 'Loading',
  successLabel = 'Done',
  onAction,
  onSuccessComplete,
  minPendingMs = 500,
  successDurationMs = 650,
  disabled,
  children,
  ...props
}: GlassActionButtonProps<T>) {
  const [status, setStatus] = React.useState<ActionStatus>('idle');
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled || status !== 'idle' || !onAction) return;

    const startedAt = Date.now();
    setStatus('pending');
    try {
      const result = await onAction();
      const elapsed = Date.now() - startedAt;
      const remainingPending = Math.max(0, minPendingMs - elapsed);
      if (remainingPending > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingPending));
      }
      if (!mountedRef.current) return;

      setStatus('success');
      if (onSuccessComplete) {
        timerRef.current = setTimeout(() => {
          if (mountedRef.current) onSuccessComplete(result);
        }, successDurationMs);
      }
    } catch {
      if (mountedRef.current) setStatus('idle');
    }
  };

  const isLocked = Boolean(disabled) || status !== 'idle';

  return (
    <motion.button
      type="button"
      layout
      disabled={isLocked}
      onClick={handleClick}
      whileTap={isLocked ? undefined : { scale: 0.96 }}
      animate={{
        scale: status === 'pending' ? 0.97 : status === 'success' ? 1.03 : 1,
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={cn(
        getLiquidGlassClasses(material, !isLocked, 'colors'),
        'inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
        'disabled:cursor-default select-none cursor-pointer',
        status === 'idle' && 'disabled:opacity-40',
        status === 'success' && 'border-emerald-300/45 bg-emerald-400/[0.14]',
        className
      )}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {status === 'pending' ? (
          <motion.span
            key="pending"
            initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Loader2 className="w-4 h-4 animate-spin shrink-0 text-white" />
            <span>{pendingLabel}</span>
          </motion.span>
        ) : status === 'success' ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, y: 10, scale: 0.92, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, scale: 0.92, filter: 'blur(4px)' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <svg
              className="w-4 h-4 shrink-0 text-emerald-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <motion.path
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.28, delay: 0.05, ease: 'easeOut' }}
              />
            </svg>
            <span>{successLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
