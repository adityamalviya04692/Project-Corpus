import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useVelocity, useScroll, MotionValue } from 'motion/react';
import { MeshAnchor, WebGLMesh, seededAnchors, useWebGLSnapshot } from './WebGLMesh';

const CORPUS_ICON_ANCHORS: MeshAnchor[] = [
  { x: 0.15, y: 0.15, color: '#14b88e', seed: 11 },
  { x: 0.5, y: 0.5, color: '#0a7a5d', seed: 22 },
  { x: 0.85, y: 0.85, color: '#3b2bb8', seed: 33 },
  { x: 0.5, y: 0.25, color: '#26c69c', seed: 44 },
];

// Winking / blinking Corpus C-Monogram Face SVG matching Project Corpus's actual icon colors
export const BotAvatar: React.FC<{
  size?: number;
  backdrop?: React.ReactNode;
  spin?: MotionValue<number> | number;
  label: string;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ size = 96, backdrop, spin = 0, label, className = '', onClick }) => {
  const rotateStyle = typeof spin === 'number' ? { transform: `rotate(${spin}deg)` } : undefined;

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`corpus-pill-btn group relative shrink-0 touch-manipulation rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#14b88e]/50 ${className}`}
      style={{ ['--avatar-size' as string]: `${size}px` }}
    >
      <div aria-hidden="true" className="absolute inset-0">
        <motion.div
          className="corpus-pill-shell size-full overflow-hidden rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.45)] ring-1 ring-white/25 transition-[box-shadow,ring-color] duration-300"
          style={typeof spin === 'number' ? rotateStyle : { rotate: spin }}
        >
          {backdrop ?? (
            <div
              className="size-full"
              style={{ background: 'linear-gradient(135deg, #14b88e 0%, #0a7a5d 55%, #3b2bb8 100%)' }}
            />
          )}
        </motion.div>
      </div>
      <motion.svg
        viewBox="0 0 96 96"
        aria-hidden="true"
        overflow="visible"
        className="pointer-events-none relative block size-full"
        style={typeof spin === 'number' ? rotateStyle : { rotate: spin }}
      >
        <circle cx="48" cy="48" r="48" fill="none" />
        {/* Stylized Corpus 'C' + balanced wink face: clear separation between eyes, center dot, and C arc */}
        <g className="corpus-logo-group">
          <path
            d="M68.5 63.5a25 25 0 1 1 0-31"
            pathLength={100}
            fill="none"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
            className="corpus-logo-c"
          />
          <circle cx="42" cy="39" r="3.4" fill="#ffffff" className="corpus-logo-wink" />
          <path
            d="M52.5 39.5c2.1-2.6 5.4-2.6 7.5 0"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            className="corpus-logo-wink"
          />
          <circle cx="49.5" cy="52" r="4.6" fill="#b9a8ff" className="corpus-logo-dot-center" />
          <circle cx="73.5" cy="48" r="3.6" fill="#ffffff" className="corpus-logo-dot-right" />
        </g>
      </motion.svg>
    </button>
  );
};

interface OrbBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  heading: number;
  grounded: boolean;
  held: boolean;
}

interface SurfaceBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  radius: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function ownSurfaceElements(container: HTMLElement, selector: string): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(selector)].filter((el) => {
    let p = el.parentElement;
    while (p && !p.querySelector(':scope > [data-avatar-layer]')) {
      p = p.parentElement;
    }
    return p === container;
  });
}

function measureSurfaces(container: HTMLElement, base: DOMRect): SurfaceBox[] {
  const boxes: SurfaceBox[] = [];
  for (const el of ownSurfaceElements(container, '[data-surface]')) {
    if (el.dataset.surface === 'text') {
      const fontSize = parseFloat(getComputedStyle(el).fontSize);
      const cap = Number(el.dataset.cap ?? 0.02);
      const range = document.createRange();
      range.selectNodeContents(el);
      const lineBoxes: SurfaceBox[] = [];
      for (const rect of range.getClientRects()) {
        if (!rect.width) continue;
        // Clamp surface top at or above visual cap-height so the orb never sinks into the glyphs
        const top = Math.min(rect.top, rect.top + (rect.height - fontSize) / 2) + cap * fontSize - base.top;
        const left = rect.left - base.left;
        const right = rect.right - base.left;
        const existing = lineBoxes.find((b) => Math.abs(b.top - top) < 0.3 * fontSize);
        if (existing) {
          existing.left = Math.min(existing.left, left);
          existing.right = Math.max(existing.right, right);
        } else {
          lineBoxes.push({ left, right, top, bottom: top + Math.max(fontSize, rect.height), radius: 0 });
        }
      }
      boxes.push(...lineBoxes);
    } else {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      boxes.push({
        left: r.left - base.left,
        top: r.top - base.top,
        right: r.right - base.left,
        bottom: r.bottom - base.top,
        radius: Math.min(radius, r.width / 2, r.height / 2),
      });
    }
  }
  const wallLeft = -base.left;
  const wallRight = document.documentElement.clientWidth - base.left;
  boxes.push({ top: -100000, bottom: 100000, left: wallLeft - 1000, right: wallLeft, radius: 0 });
  boxes.push({ top: -100000, bottom: 100000, left: wallRight, right: wallRight + 1000, radius: 0 });
  return boxes;
}

function respawnAbove(container: HTMLElement, base: DOMRect, radius: number, fromTop: boolean): OrbBody {
  const startEl = container.querySelector<HTMLElement>('[data-ball-start]');
  const startRect = startEl?.getBoundingClientRect();
  const x = startRect
    ? startRect.left - base.left + (0.1 + 0.8 * Math.random()) * startRect.width
    : base.width / 2;
  const pageTop = base.top + window.scrollY;
  return {
    x,
    y: (fromTop ? -pageTop : 0) - 2 * radius,
    vx: 0,
    vy: 0,
    angle: 360 * Math.random(),
    spin: 0,
    heading: Math.random() < 0.5 ? 1 : -1,
    grounded: false,
    held: false,
  };
}

const persistedOrbs = new Map<string, OrbBody[]>();

const StaticOrbBackdrop: React.FC<{ cacheKey: string; anchors: MeshAnchor[] }> = ({ cacheKey, anchors }) => {
  const pngUrl = useWebGLSnapshot(cacheKey, anchors);
  return (
    <div
      className="size-full bg-cover"
      style={{
        background: 'linear-gradient(135deg, #14b88e 0%, #0a7a5d 55%, #3b2bb8 100%)',
        backgroundImage: pngUrl ? `url(${pngUrl})` : undefined,
      }}
    />
  );
};

// Replicates ProductLab's `ts` 2D rigid-body physics layer for rolling, colliding, grab-and-throw Corpus Orbs
export const PhysicsOrbLayer: React.FC<{
  id?: string;
  count?: number;
  fromAbovePage?: boolean;
  still?: boolean;
  onAsk: (origin: { x: number; y: number }) => void;
}> = ({ id = 'hero', count = 2, fromAbovePage = true, still = false, onAsk }) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const orbRefs = useRef<Array<HTMLDivElement | null>>([]);
  const bodiesRef = useRef<OrbBody[] | null>(persistedOrbs.get(id) ?? null);
  const hoveredRef = useRef<boolean[]>([false, false]);
  const dragRef = useRef<Array<{
    pointer: number;
    startX: number;
    startY: number;
    clientX: number;
    clientY: number;
    offset: { x: number; y: number } | null;
    trail: Array<{ time: number; x: number; y: number }>;
  } | null>>([null, null]);
  const draggedRecentlyRef = useRef<boolean[]>([false, false]);
  const spin0 = useMotionValue(0);
  const spin1 = useMotionValue(0);
  const spins = [spin0, spin1].slice(0, count);

  const visibleRef = useRef(false);
  const dirtyRef = useRef(true);
  const worldRef = useRef<{ surfaces: SurfaceBox[]; height: number; radius: number } | null>(null);

  const { scrollY } = useScroll();
  const rawVel = useVelocity(scrollY);
  const clampedVel = useTransform(rawVel, (v) => clamp(v, -4000, 4000));
  const smoothVel = useSpring(clampedVel, { stiffness: 120, damping: 30 });
  const prevVelRef = useRef(0);

  useEffect(() => {
    const parent = layerRef.current?.parentElement;
    if (!parent) return;

    const markDirty = () => {
      dirtyRef.current = true;
    };
    const ro = new ResizeObserver(markDirty);
    ro.observe(parent);
    ownSurfaceElements(parent, '[data-surface]').forEach((el) => ro.observe(el));
    window.addEventListener('resize', markDirty);
    document.fonts?.ready.then(markDirty);

    let settleTimers: Array<ReturnType<typeof setTimeout>> = [];
    const io = new IntersectionObserver(
      ([entry]) => {
        const nowVis = !!entry?.isIntersecting;
        visibleRef.current = nowVis;
        if (nowVis) {
          markDirty();
          // Re-measure after whileInView reveal transitions (duration 0.8s) settle
          settleTimers = [150, 500, 950].map((ms) => setTimeout(markDirty, ms));
        }
      },
      { rootMargin: '200px 0px' }
    );
    io.observe(parent);

    return () => {
      ro.disconnect();
      io.disconnect();
      settleTimers.forEach(clearTimeout);
      window.removeEventListener('resize', markDirty);
      if (bodiesRef.current) persistedOrbs.set(id, bodiesRef.current);
    };
  }, [id]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const parent = layerRef.current?.parentElement;
      const firstOrb = orbRefs.current[0];
      if (!visibleRef.current || !parent || !firstOrb) {
        prevVelRef.current = smoothVel.get();
        return;
      }

      if (dirtyRef.current || now - startTime < 1500 || !worldRef.current) {
        const radius = firstOrb.offsetWidth / 2;
        if (!radius) return;
        const base = parent.getBoundingClientRect();
        const surfaces = measureSurfaces(parent, base);
        let initialBodies = bodiesRef.current;
        if (!initialBodies) {
          const starts = ownSurfaceElements(parent, '[data-ball-start]');
          if (starts.length >= count) {
            initialBodies = starts.slice(0, count).map((el, idx) => {
              const r = el.getBoundingClientRect();
              const fontSize = el.dataset.surface === 'text' ? parseFloat(getComputedStyle(el).fontSize) : 0;
              const cap = el.dataset.surface === 'text' ? Number(el.dataset.cap ?? 0.02) : 0;
              const surfaceTop = r.top - base.top + cap * fontSize;
              const x = r.left - base.left + Number(el.dataset.ballStart ?? 0.5) * r.width;
              return idx === 0 && fromAbovePage
                ? { ...respawnAbove(parent, base, radius, true), x }
                : { x, y: surfaceTop - radius - 2, vx: 0, vy: 0, angle: 0, spin: 0, heading: -1, grounded: true, held: false };
            });
          } else {
            initialBodies = Array.from({ length: count }, (_, idx) => respawnAbove(parent, base, radius, idx === 0 && fromAbovePage));
          }
          bodiesRef.current = initialBodies;
        }
        worldRef.current = { surfaces, height: base.height, radius };
        dirtyRef.current = false;
        // Ensure any grounded orb rides above newly-settled surfaces (e.g. after whileInView y:48->0)
        for (const b of bodiesRef.current ?? []) {
          if (b.held) continue;
          for (const box of surfaces) {
            if (b.x >= box.left - radius * 0.5 && b.x <= box.right + radius * 0.5 && b.y + radius > box.top && b.y < box.bottom) {
              b.y = box.top - radius - 2;
              b.vy = 0;
              b.grounded = true;
            }
          }
        }
      }

      if (!bodiesRef.current || !worldRef.current) return;
      const { surfaces, height, radius } = worldRef.current;
      const scale = radius / 48;
      const curVel = smoothVel.get();
      const dVel = dt > 0 ? (curVel - prevVelRef.current) / dt : 0;
      prevVelRef.current = curVel;
      const lift = clamp(0.45 * dVel, -6000 * scale, 6000 * scale);

      const forces = hoveredRef.current.map((hov) => ({
        speed: hov || reduced ? 0 : 0.4 * radius + 0.4 * curVel,
        lift: reduced ? 0 : lift,
      }));

      let cachedRect: DOMRect | null = null;
      bodiesRef.current.forEach((b, idx) => {
        const drag = dragRef.current[idx];
        if (!drag?.offset) return;
        cachedRect ??= parent.getBoundingClientRect();
        b.x = drag.clientX - cachedRect.left + drag.offset.x;
        b.y = drag.clientY - cachedRect.top + drag.offset.y;
        const ts = performance.now();
        drag.trail.push({ time: ts, x: b.x, y: b.y });
        while (drag.trail.length > 2 && ts - drag.trail[0].time > 100) drag.trail.shift();
        const oldest = drag.trail[0];
        const span = (ts - oldest.time) / 1000;
        b.vx = span > 0 ? (b.x - oldest.x) / span : 0;
        b.vy = span > 0 ? (b.y - oldest.y) / span : 0;
      });

      const subStep = 1 / 240;
      let remaining = dt;
      while (remaining > 0) {
        const h = Math.min(subStep, remaining);
        remaining -= h;

        bodiesRef.current.forEach((b, idx) => {
          if (!b.held) {
            if (b.grounded) {
              const targetVx = b.heading * forces[idx].speed;
              const maxAccel = 700 * scale * h;
              b.vx += clamp(targetVx - b.vx, -maxAccel, maxAccel);
            }
            b.vy += (2600 * scale + forces[idx].lift) * h;
            b.vy = Math.min(b.vy, 1800 * scale);
            b.x += b.vx * h;
            b.y += b.vy * h;
          }
        });

        for (const b of bodiesRef.current) {
          b.grounded = false;
          if (b.held) continue;
          for (const box of surfaces) {
            const rBox = box.radius;
            const cx = clamp(b.x, box.left + rBox, box.right - rBox);
            const cy = clamp(b.y, box.top + rBox, box.bottom - rBox);
            let nx = b.x - cx;
            let ny = b.y - cy;
            const dist = Math.hypot(nx, ny);
            const minDist = radius + rBox;
            if (dist >= minDist) continue;
            if (dist < 0.001) {
              nx = 0;
              ny = -1;
            } else {
              nx /= dist;
              ny /= dist;
            }
            b.x += nx * (minDist - dist);
            b.y += ny * (minDist - dist);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              const bounce = -vn > 140 * scale ? 0.3 : 0;
              b.vx -= (1 + bounce) * vn * nx;
              b.vy -= (1 + bounce) * vn * ny;
            }
            if (ny < -0.5) b.grounded = true;
            if (Math.abs(nx) > 0.7 && Math.sign(nx) !== b.heading) {
              b.heading = nx > 0 ? 1 : -1;
            }
          }
        }

        // Ball-to-ball collision
        for (let i = 0; i < bodiesRef.current.length; i++) {
          for (let j = i + 1; j < bodiesRef.current.length; j++) {
            const a = bodiesRef.current[i];
            const b = bodiesRef.current[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minD = 2 * radius;
            if (dist >= minD || dist < 0.001) continue;
            dx /= dist;
            dy /= dist;
            const overlap = minD - dist;
            const ratio = a.held ? 0 : b.held ? 1 : 0.5;
            a.x -= dx * overlap * ratio;
            a.y -= dy * overlap * ratio;
            b.x += dx * overlap * (1 - ratio);
            b.y += dy * overlap * (1 - ratio);
            const relV = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
            if (relV > 0) {
              const imp = (1.3 * relV) / 2;
              a.vx -= imp * dx;
              a.vy -= imp * dy;
              b.vx += imp * dx;
              b.vy += imp * dy;
              a.heading = dx > 0 ? -1 : 1;
              b.heading = dx > 0 ? 1 : -1;
            }
          }
        }

        for (const b of bodiesRef.current) {
          if (b.grounded || b.held) {
            b.spin = (b.vx / radius) * (180 / Math.PI);
          }
          b.angle = (b.angle + b.spin * h) % 360;
        }
      }

      bodiesRef.current.forEach((b, idx) => {
        if (b.y + radius > height && !b.held) {
          Object.assign(b, respawnAbove(parent, parent.getBoundingClientRect(), radius, fromAbovePage));
        }
        const el = orbRefs.current[idx];
        if (el) el.style.transform = `translate(${b.x - radius}px, ${b.y - radius}px)`;
        spins[idx].set(b.angle);
      });
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [count, fromAbovePage]);

  const releasePointer = (idx: number, pointerId: number) => {
    const drag = dragRef.current[idx];
    const body = bodiesRef.current?.[idx];
    if (!drag || drag.pointer !== pointerId) return;
    dragRef.current[idx] = null;
    if (body && drag.offset) {
      const maxSpeed = ((worldRef.current?.radius ?? 48) / 48) * 4000;
      const spd = Math.hypot(body.vx, body.vy);
      if (spd > maxSpeed) {
        body.vx *= maxSpeed / spd;
        body.vy *= maxSpeed / spd;
      }
      if (Math.abs(body.vx) > 1) body.heading = body.vx > 0 ? 1 : -1;
      body.held = false;
      draggedRecentlyRef.current[idx] = true;
    }
  };

  return (
    <div ref={layerRef} data-avatar-layer="true" className="pointer-events-none absolute inset-0 z-10">
      {spins.map((spinVal, idx) => (
        <div
          key={idx}
          ref={(el) => {
            orbRefs.current[idx] = el;
          }}
          className="pointer-events-auto absolute top-0 left-0 size-[min(86px,calc(0.6rem+4.5vw))] touch-none select-none"
          style={{ transform: 'translate(-9999px, 0)' }}
          onPointerEnter={() => {
            hoveredRef.current[idx] = true;
          }}
          onPointerLeave={() => {
            hoveredRef.current[idx] = false;
          }}
          onPointerDown={(e) => {
            if (e.button === 0 && bodiesRef.current) {
              dragRef.current[idx] = {
                pointer: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                clientX: e.clientX,
                clientY: e.clientY,
                offset: null,
                trail: [],
              };
            }
          }}
          onPointerMove={(e) => {
            const drag = dragRef.current[idx];
            const body = bodiesRef.current?.[idx];
            const parent = layerRef.current?.parentElement;
            if (!drag || !body || !parent || drag.pointer !== e.pointerId) return;
            if (e.buttons === 0) {
              dragRef.current[idx] = null;
              return;
            }
            drag.clientX = e.clientX;
            drag.clientY = e.clientY;
            if (!drag.offset && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return;
            const rect = parent.getBoundingClientRect();
            drag.offset = {
              x: body.x - (e.clientX - rect.left),
              y: body.y - (e.clientY - rect.top),
            };
            body.held = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => releasePointer(idx, e.pointerId)}
          onPointerCancel={(e) => releasePointer(idx, e.pointerId)}
          onClickCapture={(e) => {
            if (draggedRecentlyRef.current[idx]) {
              draggedRecentlyRef.current[idx] = false;
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <BotAvatar
            size={86}
            spin={spinVal}
            label="Ask Corpus AI assistant"
            className="block size-full cursor-grab active:cursor-grabbing"
            backdrop={
              still ? (
                <StaticOrbBackdrop cacheKey={`avatar-${id}-corpus`} anchors={CORPUS_ICON_ANCHORS} />
              ) : (
                <WebGLMesh anchors={CORPUS_ICON_ANCHORS} className="size-full" />
              )
            }
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onAsk({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
          />
        </div>
      ))}
    </div>
  );
};
