import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion } from 'motion/react';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export function runCircularViewTransition(
  update: () => void,
  origin?: { x: number; y: number }
) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (typeof doc.startViewTransition !== 'function' || prefersReduced) {
    update();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  try {
    doc
      .startViewTransition(() => flushSync(update))
      .ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 700,
            easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
  } catch {
    update();
  }
}

export function revealMotionProps(index = 0) {
  return {
    'data-reveal': '',
    initial: { opacity: 0, y: 48 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px -15% 0px' },
    transition: { duration: 0.8, delay: 0.15 * index, ease: EDITORIAL_EASE },
  };
}

export const RevealBlock: React.FC<{ children: React.ReactNode; delayIndex?: number; className?: string }> = ({
  children,
  delayIndex = 0,
  className = '',
}) => (
  <motion.div {...revealMotionProps(delayIndex)} className={className}>
    {children}
  </motion.div>
);

interface RowSegment {
  y: number;
  from: number;
  to: number;
}

interface ColSegment {
  x: number;
  top: number;
  bottom: number;
}

interface GridGeometry {
  rows: RowSegment[];
  columns: ColSegment[];
  crossings: Array<{ x: number; y: number }>;
}

function mergeIntervals<T>(
  items: T[],
  getStart: (item: T) => number,
  getEnd: (item: T) => number,
  setEnd: (item: T, end: number) => void
): T[] {
  const out: T[] = [];
  let current: T | undefined;
  for (const item of [...items].sort((a, b) => getStart(a) - getStart(b))) {
    if (current && getStart(item) <= getEnd(current) + 1) {
      setEnd(current, Math.max(getEnd(current), getEnd(item)));
    } else {
      current = { ...item };
      out.push(current);
    }
  }
  return out;
}

function measureLayoutSafe<T>(fn: () => T): T {
  const root = document.documentElement;
  root.classList.add('measuring-layout');
  try {
    return fn();
  } finally {
    root.classList.remove('measuring-layout');
  }
}

export const EditorialGridOverlay: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [geo, setGeo] = useState<GridGeometry | null>(null);

  useEffect(() => {
    const parent = svgRef.current?.parentElement;
    if (!parent) return;

    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setGeo(
          measureLayoutSafe(() => {
            const pRect = parent.getBoundingClientRect();
            const snap = (v: number) => Math.round(v) - 0.5;
            const rowMap = new Map<number, RowSegment[]>();
            const colMap = new Map<number, ColSegment[]>();

            for (const el of parent.querySelectorAll<HTMLElement>('[data-grid]')) {
              const r = el.getBoundingClientRect();
              const top = r.top - pRect.top;
              const bottom = r.bottom - pRect.top;
              const span = el.dataset.gridSpan;
              const from = span === 'end' ? snap(r.left - pRect.left) : 0;
              const to = span === 'start' ? snap(r.right - pRect.left) : Infinity;

              for (const edge of el.dataset.grid?.split(' ') ?? []) {
                if (edge === 'top' || edge === 'bottom') {
                  const y = snap(edge === 'top' ? top : bottom);
                  rowMap.set(y, [...(rowMap.get(y) ?? []), { y, from, to }]);
                }
                if (edge === 'left' || edge === 'right') {
                  const x = snap((edge === 'left' ? r.left : r.right) - pRect.left);
                  colMap.set(x, [...(colMap.get(x) ?? []), { x, top: snap(top), bottom: snap(bottom) }]);
                }
              }
            }

            const rows = [...rowMap.values()].flatMap((segs) =>
              mergeIntervals(segs, (s) => s.from, (s) => s.to, (s, e) => {
                s.to = e;
              })
            );
            const columns = [...colMap.values()].flatMap((segs) =>
              mergeIntervals(segs, (s) => s.top, (s) => s.bottom, (s, e) => {
                s.bottom = e;
              })
            );
            const crossings = rows.flatMap(({ y, from, to }) =>
              columns
                .filter(({ x, top, bottom }) => top - 1 <= y && y <= bottom + 1 && from - 1 <= x && x <= to + 1)
                .map(({ x }) => ({ x, y }))
            );

            return { rows, columns, crossings };
          })
        );
      });
    };

    const ro = new ResizeObserver(measure);
    const observeAll = () => {
      ro.observe(parent);
      parent.querySelectorAll('[data-grid]').forEach((el) => ro.observe(el));
    };
    observeAll();

    const mo = new MutationObserver(() => {
      observeAll();
      measure();
    });
    mo.observe(parent, { childList: true, subtree: true });
    document.fonts?.ready.then(measure);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="page-column pointer-events-none absolute inset-x-0 inset-y-0">
        <div data-grid="left right" className="h-full" />
      </div>
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 size-full text-[var(--line)]"
      >
        {geo?.rows.map(({ y, from, to }) => (
          <line
            key={`r-${y}-${from}`}
            x1={from}
            x2={to === Infinity ? '100%' : to}
            y1={y}
            y2={y}
            stroke="currentColor"
          />
        ))}
        {geo?.columns.map(({ x, top, bottom }) => (
          <line key={`c-${x}-${top}`} x1={x} x2={x} y1={top} y2={bottom} stroke="currentColor" />
        ))}
        {geo?.crossings.map(({ x, y }) => (
          <circle
            key={`x-${x}-${y}`}
            cx={x}
            cy={y}
            r="3.2"
            fill="var(--background)"
            stroke="var(--line-2)"
          />
        ))}
      </svg>
    </>
  );
};

export const SectionEdgeRule: React.FC<{ edge: 'top' | 'bottom'; splitGap?: boolean }> = ({
  edge,
  splitGap = false,
}) => {
  const dotCls =
    'absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--line-2)] bg-[var(--background)]';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 -z-10 h-px ${edge === 'top' ? '-top-px' : 'bottom-0'}`}
    >
      <div className="absolute inset-y-0 left-[calc(50%-50vw)] w-screen bg-[var(--line)]" />
      <div className={`${dotCls} left-[-0.5px]`} />
      <div className={`${dotCls} left-[calc(100%-0.5px)]`} />
      {splitGap && (
        <>
          <div className={`${dotCls} left-[calc(34%-0.5px)] max-md:hidden`} />
          <div className={`${dotCls} left-[calc(34%+23.5px)] max-md:hidden`} />
        </>
      )}
    </div>
  );
};
