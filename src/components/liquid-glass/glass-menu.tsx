'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { getLiquidGlassClasses } from '@/components/liquid-glass';
import { cn } from '@/lib/utils';

interface TriggerConfig {
  children: React.ReactNode;
  ariaLabel?: string;
  className?: string;
}

interface ContentConfig {
  children: React.ReactNode;
  align: 'start' | 'center' | 'end';
  className?: string;
  style?: React.CSSProperties;
}

interface GlassMenuContextValue {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const GlassMenuContext = React.createContext<GlassMenuContextValue | null>(null);

function useGlassMenu() {
  const ctx = React.useContext(GlassMenuContext);
  if (!ctx) {
    throw new Error('GlassMenu components must be used within a <GlassMenu>.');
  }
  return ctx;
}

export interface GlassMenuProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function GlassMenu({
  children,
  open: controlledOpen,
  onOpenChange,
  className,
}: GlassMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = React.useCallback<React.Dispatch<React.SetStateAction<boolean>>>(
    (next) => {
      const value = typeof next === 'function' ? next(open) : next;
      if (controlledOpen === undefined) setUncontrolledOpen(value);
      onOpenChange?.(value);
    },
    [controlledOpen, onOpenChange, open]
  );

  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpen]);

  let triggerConfig: TriggerConfig | null = null;
  let contentConfig: ContentConfig | null = null;

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === GlassMenuTrigger) {
      const props = child.props as GlassMenuTriggerProps;
      triggerConfig = {
        children: props.children,
        ariaLabel: props['aria-label'],
        className: props.className,
      };
    } else if (child.type === GlassMenuContent) {
      const props = child.props as GlassMenuContentProps;
      contentConfig = {
        children: props.children,
        align: props.align ?? 'end',
        className: props.className,
        style: props.style,
      };
    }
  });

  const align = contentConfig?.align ?? 'end';
  const alignPositionClass =
    align === 'start'
      ? 'left-0 origin-top-left'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2 origin-top'
        : 'right-0 origin-top-right';
  const triggerAlignClass =
    align === 'start'
      ? 'left-0'
      : align === 'center'
        ? 'left-1/2 -translate-x-1/2'
        : 'right-0';

  return (
    <GlassMenuContext.Provider value={{ open, setOpen }}>
      <div
        ref={containerRef}
        className={cn('relative inline-flex h-9 w-9 shrink-0', className)}
      >
        <motion.div
          initial={false}
          animate={
            open
              ? {
                  width: 280,
                  height: 'auto',
                  borderRadius: 22,
                  backgroundColor: 'rgba(26, 26, 30, 0.82)',
                }
              : {
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                }
          }
          whileHover={
            open ? undefined : { backgroundColor: 'rgba(255, 255, 255, 0.09)' }
          }
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 34,
            mass: 0.75,
          }}
          className={cn(
            getLiquidGlassClasses('regular', false, 'colors'),
            'absolute top-0 z-50 overflow-hidden',
            'shadow-[inset_0_1px_1px_rgba(255,255,255,0.34),inset_0_-1px_1px_rgba(255,255,255,0.08),0_20px_44px_-10px_rgba(0,0,0,0.65)]',
            !open && 'hover:border-white/30',
            open && 'border-white/20',
            alignPositionClass
          )}
          style={{ maxWidth: 'calc(100vw - 24px)', ...contentConfig?.style }}
        >
          {/* Round Three-Dots Trigger */}
          <motion.button
            type="button"
            aria-label={triggerConfig?.ariaLabel ?? 'More'}
            aria-expanded={open}
            aria-haspopup="menu"
            tabIndex={open ? -1 : 0}
            onClick={() => setOpen(true)}
            initial={false}
            animate={
              open
                ? { opacity: 0, scale: 0.55 }
                : { opacity: 1, scale: 1 }
            }
            whileTap={open ? undefined : { scale: 0.92 }}
            transition={{
              duration: open ? 0.12 : 0.16,
              delay: open ? 0 : 0.06,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={cn(
              'absolute top-0 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 select-none',
              triggerAlignClass,
              open ? 'pointer-events-none' : 'cursor-pointer',
              triggerConfig?.className
            )}
          >
            {triggerConfig?.children}
          </motion.button>

          {/* Expanded Menu Content (fixed width prevents text reflow jitter) */}
          <motion.div
            role="menu"
            aria-hidden={!open}
            initial={false}
            animate={
              open
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: -4 }
            }
            transition={{
              duration: open ? 0.18 : 0.1,
              delay: open ? 0.04 : 0,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={cn(
              'relative z-10 w-[280px] max-w-[calc(100vw-24px)] p-1.5 flex flex-col gap-0.5',
              open ? 'pointer-events-auto' : 'pointer-events-none',
              contentConfig?.className
            )}
          >
            {contentConfig?.children}
          </motion.div>
        </motion.div>
      </div>
    </GlassMenuContext.Provider>
  );
}

export interface GlassMenuTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export function GlassMenuTrigger(_props: GlassMenuTriggerProps) {
  return null;
}

export interface GlassMenuContentProps {
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  style?: React.CSSProperties;
}

export function GlassMenuContent(_props: GlassMenuContentProps) {
  return null;
}

export interface GlassMenuItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  destructive?: boolean;
  closeOnSelect?: boolean;
}

export const GlassMenuItem = React.forwardRef<
  HTMLButtonElement,
  GlassMenuItemProps
>(
  (
    {
      className,
      destructive = false,
      closeOnSelect = true,
      onClick,
      children,
      ...props
    },
    ref
  ) => {
    const { open, setOpen } = useGlassMenu();

    return (
      <button
        ref={ref}
        type="button"
        role="menuitem"
        tabIndex={open ? 0 : -1}
        onClick={(e) => {
          onClick?.(e);
          if (closeOnSelect) setOpen(false);
        }}
        className={cn(
          'flex w-full items-center gap-3 rounded-[16px] px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors duration-150 outline-none select-none cursor-pointer',
          destructive
            ? 'text-red-400 hover:bg-red-500/15 focus-visible:bg-red-500/15'
            : 'text-white/90 hover:bg-white/10 hover:text-white focus-visible:bg-white/10',
          props.disabled && 'opacity-50 cursor-default pointer-events-none',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
GlassMenuItem.displayName = 'GlassMenuItem';

export function GlassMenuSeparator({ className }: { className?: string }) {
  return (
    <div
      role="separator"
      className={cn('my-1 h-px bg-white/10 mx-2', className)}
    />
  );
}

const GlassMenuSubContext = React.createContext<{
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
} | null>(null);

export function GlassMenuSub({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <GlassMenuSubContext.Provider value={{ open, setOpen }}>
      <div className="relative">{children}</div>
    </GlassMenuSubContext.Provider>
  );
}

export function GlassMenuSubTrigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ctx = React.useContext(GlassMenuSubContext);
  return (
    <button
      type="button"
      onClick={() => ctx?.setOpen((v) => !v)}
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-[16px] px-3.5 py-2.5 text-left text-[15px] font-medium text-white/90 hover:bg-white/10 hover:text-white transition-colors outline-none cursor-pointer',
        className
      )}
    >
      <span className="inline-flex items-center gap-3">{children}</span>
      <ChevronRight className="w-4 h-4 text-white/50" />
    </button>
  );
}

export function GlassMenuSubContent({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ctx = React.useContext(GlassMenuSubContext);
  if (!ctx?.open) return null;
  return (
    <div
      className={cn(
        'mt-1 ml-3 flex flex-col gap-0.5 border-l border-white/10 pl-2',
        className
      )}
    >
      {children}
    </div>
  );
}
