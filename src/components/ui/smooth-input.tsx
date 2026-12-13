import {
  type ChangeEvent,
  type ChangeEventHandler,
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type FocusEventHandler,
  type ForwardedRef,
  type KeyboardEventHandler,
  type MouseEventHandler,
  type MutableRefObject,
  type ReactEventHandler,
  type UIEventHandler,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';

type SmoothInputProps = ComponentPropsWithoutRef<'input'>;
type SmoothTextareaProps = ComponentPropsWithoutRef<'textarea'>;

const WRAPPER_CLASS_RE =
  /^(?:[a-z0-9-]+:)*(?:w-|h-|min-w-|max-w-|flex-|grow(?:-|$)|shrink(?:-|$)|basis-|self-|order-|col-|row-|z-)/;

const extractWrapperClasses = (className?: string) => {
  if (!className) return '';
  return className
    .split(/\s+/)
    .filter((token) => WRAPPER_CLASS_RE.test(token))
    .join(' ');
};

const assignRef = <T,>(
  localRef: MutableRefObject<T | null>,
  forwardedRef: ForwardedRef<T>,
  node: T | null
) => {
  localRef.current = node;
  if (typeof forwardedRef === 'function') forwardedRef(node);
  else if (forwardedRef) forwardedRef.current = node;
};

const useSmoothCaret = () => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(0);
  const height = useMotionValue(18);
  const backgroundColor = useMotionValue('currentColor');
  const reducedMotion = useReducedMotion();
  const springConfig = reducedMotion
    ? { stiffness: 10000, damping: 100, mass: 0.1 }
    : { stiffness: 1800, damping: 62, mass: 0.15 };

  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  const move = useCallback(
    (nextX: number, nextY: number, snap = false) => {
      x.set(nextX);
      y.set(nextY);
      if (snap) {
        springX.jump(nextX);
        springY.jump(nextY);
      }
    },
    [x, y, springX, springY]
  );

  const syncAppearance = useCallback(
    (styles: CSSStyleDeclaration) => {
      const fontSize = parseFloat(styles.fontSize) || 16;
      const caretHeight = fontSize * 1.15;
      height.set(caretHeight);
      backgroundColor.set(styles.color || 'currentColor');
      return caretHeight;
    },
    [height, backgroundColor]
  );

  return useMemo(
    () => ({ opacity, height, backgroundColor, springX, springY, move, syncAppearance }),
    [opacity, height, backgroundColor, springX, springY, move, syncAppearance]
  );
};

const useCaretSync = (
  elementRef: MutableRefObject<HTMLElement | null>,
  updateCaret: (snap?: boolean) => void
) => {
  useLayoutEffect(() => {
    updateCaret();
  });

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    let cancelled = false;
    const sync = () => {
      if (!cancelled) updateCaret(true);
    };

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(el);
    document.fonts?.ready.then(sync);

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [elementRef, updateCaret]);
};

interface CaretEventProps<T> {
  onFocus?: FocusEventHandler<T>;
  onBlur?: FocusEventHandler<T>;
  onChange?: ChangeEventHandler<T>;
  onKeyUp?: KeyboardEventHandler<T>;
  onClick?: MouseEventHandler<T>;
  onSelect?: ReactEventHandler<T>;
  onScroll?: UIEventHandler<T>;
}

const createCaretHandlers = <T extends HTMLInputElement | HTMLTextAreaElement>(
  elementRef: MutableRefObject<T | null>,
  caret: ReturnType<typeof useSmoothCaret>,
  updateCaret: (snap?: boolean) => void,
  props: CaretEventProps<T>
) => ({
  onFocus: (event: FocusEvent<T>) => {
    const wasHidden = caret.opacity.get() === 0;
    caret.opacity.set(1);
    updateCaret(wasHidden);
    props.onFocus?.(event);
  },
  onBlur: (event: FocusEvent<T>) => {
    caret.opacity.set(0);
    props.onBlur?.(event);
  },
  onChange: (event: ChangeEvent<T>) => {
    if (document.activeElement === elementRef.current) caret.opacity.set(1);
    props.onChange?.(event);
    updateCaret();
  },
  onKeyUp: (event: React.KeyboardEvent<T>) => {
    updateCaret();
    props.onKeyUp?.(event);
  },
  onClick: (event: React.MouseEvent<T>) => {
    updateCaret();
    props.onClick?.(event);
  },
  onSelect: (event: React.SyntheticEvent<T>) => {
    updateCaret();
    props.onSelect?.(event);
  },
  onScroll: (event: React.UIEvent<T>) => {
    updateCaret(true);
    props.onScroll?.(event);
  },
});

const SmoothCaret = ({ caret }: { caret: ReturnType<typeof useSmoothCaret> }) => (
  <motion.span
    aria-hidden
    className="pointer-events-none absolute left-0 top-0 z-50 w-[2px] rounded-full"
    style={{
      x: caret.springX,
      y: caret.springY,
      opacity: caret.opacity,
      height: caret.height,
      backgroundColor: caret.backgroundColor,
    }}
  />
);

/** An input with a spring-following caret that keeps the native input behavior. */
export const SmoothInput = forwardRef<HTMLInputElement, SmoothInputProps>(
  (
    { className, style, onFocus, onBlur, onChange, onKeyUp, onClick, onSelect, onScroll, ...props },
    forwardedRef
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const measureRef = useRef<HTMLSpanElement>(null);
    const caret = useSmoothCaret();

    const updateCaret = useCallback(
      (snap = false) => {
        const input = inputRef.current;
        const measure = measureRef.current;
        if (!input || !measure) return;

        const styles = window.getComputedStyle(input);
        const caretHeight = caret.syncAppearance(styles);

        measure.style.fontFamily = styles.fontFamily;
        measure.style.fontSize = styles.fontSize;
        measure.style.fontWeight = styles.fontWeight;
        measure.style.fontStyle = styles.fontStyle;
        measure.style.letterSpacing = styles.letterSpacing;
        measure.style.textTransform = styles.textTransform;
        measure.style.fontFeatureSettings = styles.fontFeatureSettings;
        measure.textContent = input.value.slice(0, input.selectionStart ?? input.value.length);

        const paddingLeft = parseFloat(styles.paddingLeft) || 0;
        const paddingRight = parseFloat(styles.paddingRight) || 0;
        const paddingTop = parseFloat(styles.paddingTop) || 0;
        const paddingBottom = parseFloat(styles.paddingBottom) || 0;

        const rawX = measure.getBoundingClientRect().width + paddingLeft - input.scrollLeft;
        const maxX = Math.max(paddingLeft, input.clientWidth - paddingRight);
        const nextX = Math.min(Math.max(paddingLeft, rawX), maxX);

        const contentHeight = input.clientHeight - paddingTop - paddingBottom;
        const nextY = paddingTop + Math.max(0, (contentHeight - caretHeight) / 2);

        caret.move(nextX, nextY, snap);
      },
      [caret]
    );

    useCaretSync(inputRef, updateCaret);

    return (
      <span className={cn('relative block min-w-0', extractWrapperClasses(className))}>
        <input
          {...props}
          ref={(node) => assignRef(inputRef, forwardedRef, node)}
          className={cn('caret-transparent block w-full outline-none focus:outline-none', className)}
          style={style}
          {...createCaretHandlers(inputRef, caret, updateCaret, {
            onFocus,
            onBlur,
            onChange,
            onKeyUp,
            onClick,
            onSelect,
            onScroll,
          })}
        />
        <span
          ref={measureRef}
          aria-hidden
          className="pointer-events-none invisible absolute left-0 top-0 whitespace-pre"
        />
        <SmoothCaret caret={caret} />
      </span>
    );
  }
);
SmoothInput.displayName = 'SmoothInput';

/** Textarea companion: the caret glides to the current line while text wraps normally. */
export const SmoothTextarea = forwardRef<HTMLTextAreaElement, SmoothTextareaProps>(
  (
    { className, style, onFocus, onBlur, onChange, onKeyUp, onClick, onSelect, onScroll, ...props },
    forwardedRef
  ) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const mirrorRef = useRef<HTMLDivElement>(null);
    const mirrorTextRef = useRef<HTMLSpanElement>(null);
    const mirrorMarkerRef = useRef<HTMLSpanElement>(null);
    const lastMirrorKeyRef = useRef<string>('');
    const caret = useSmoothCaret();

    const updateCaret = useCallback(
      (snap = false) => {
        const textarea = textareaRef.current;
        const mirror = mirrorRef.current;
        const mirrorText = mirrorTextRef.current;
        const mirrorMarker = mirrorMarkerRef.current;
        if (!textarea || !mirror || !mirrorText || !mirrorMarker) return;

        const styles = window.getComputedStyle(textarea);
        const caretHeight = caret.syncAppearance(styles);
        const targetWidth =
          styles.boxSizing === 'border-box' ? textarea.offsetWidth : textarea.clientWidth;
        const styleKey = `${styles.fontFamily}|${styles.fontSize}|${styles.fontWeight}|${styles.letterSpacing}|${styles.lineHeight}|${styles.padding}|${targetWidth}`;

        if (lastMirrorKeyRef.current !== styleKey) {
          lastMirrorKeyRef.current = styleKey;
          mirror.style.fontFamily = styles.fontFamily;
          mirror.style.fontSize = styles.fontSize;
          mirror.style.fontWeight = styles.fontWeight;
          mirror.style.fontStyle = styles.fontStyle;
          mirror.style.letterSpacing = styles.letterSpacing;
          mirror.style.lineHeight = styles.lineHeight;
          mirror.style.padding = styles.padding;
          mirror.style.border = styles.border;
          mirror.style.boxSizing = styles.boxSizing;
          mirror.style.textTransform = styles.textTransform;
          mirror.style.fontFeatureSettings = styles.fontFeatureSettings;
          mirror.style.tabSize = styles.tabSize;
          mirror.style.wordBreak = styles.wordBreak;
          mirror.style.overflowWrap = styles.overflowWrap;
          mirror.style.width = `${targetWidth}px`;
        }

        mirrorText.textContent = textarea.value.slice(
          0,
          textarea.selectionStart ?? textarea.value.length
        );

        const markerRect = mirrorMarker.getBoundingClientRect();
        const mirrorRect = mirror.getBoundingClientRect();
        const paddingLeft = parseFloat(styles.paddingLeft) || 0;
        const paddingRight = parseFloat(styles.paddingRight) || 0;

        const rawX = markerRect.left - mirrorRect.left - textarea.scrollLeft;
        const maxX = Math.max(paddingLeft, textarea.clientWidth - paddingRight);
        const nextX = Math.min(Math.max(paddingLeft, rawX), maxX);
        const nextY =
          markerRect.top -
          mirrorRect.top -
          textarea.scrollTop +
          Math.max(0, (markerRect.height - caretHeight) / 2);

        caret.move(nextX, nextY, snap);
      },
      [caret]
    );

    useCaretSync(textareaRef, updateCaret);

    return (
      <span className={cn('relative block min-w-0 flex-1', extractWrapperClasses(className))}>
        <textarea
          {...props}
          ref={(node) => assignRef(textareaRef, forwardedRef, node)}
          className={cn('caret-transparent block w-full outline-none focus:outline-none', className)}
          style={style}
          {...createCaretHandlers(textareaRef, caret, updateCaret, {
            onFocus,
            onBlur,
            onChange,
            onKeyUp,
            onClick,
            onSelect,
            onScroll,
          })}
        />
        <div
          ref={mirrorRef}
          aria-hidden
          className="pointer-events-none invisible absolute left-0 top-0 whitespace-pre-wrap break-words"
        >
          <span ref={mirrorTextRef} />
          <span ref={mirrorMarkerRef}>{'\u200b'}</span>
        </div>
        <SmoothCaret caret={caret} />
      </span>
    );
  }
);
SmoothTextarea.displayName = 'SmoothTextarea';
