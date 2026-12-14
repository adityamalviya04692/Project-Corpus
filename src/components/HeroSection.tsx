import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUp, Check, FileText, Upload, X } from 'lucide-react';
import { HERO_DEMO_DATA } from '../data/corpusData';
import { PhysicsOrbLayer } from './BotAvatar';
import { EDITORIAL_EASE } from './EditorialGrid';

const LOOP_SECONDS = 18;
const TIMINGS = {
  typeQ1: [0.3, 2.2],
  sendQ1: 2.35,
  retrieve: [2.4, 3.6],
  answer: [3.6, 7.2],
  typeQ2: [8.0, 9.5],
  sendQ2: 9.65,
  sql: [9.8, 11.4],
  bars: [11.4, 12.6],
} as const;

function sliceProgress(text: string, range: readonly [number, number], t: number): string {
  const pct = Math.max(0, Math.min(1, (t - range[0]) / (range[1] - range[0])));
  return text.slice(0, Math.round(pct * text.length));
}

// Word-by-word streaming helper across cited answer segments
function streamWordsByProgress(
  segments: ReadonlyArray<{ text: string; cite?: number }>,
  range: readonly [number, number],
  t: number
) {
  const pct = Math.max(0, Math.min(1, (t - range[0]) / (range[1] - range[0])));
  const segWords = segments.map((s) => s.text.split(/(\s+)/).filter(Boolean));
  const totalTokens = segWords.reduce((sum, arr) => sum + arr.length, 0);
  let remaining = Math.floor(pct * totalTokens);

  return segments.map((seg, idx) => {
    const tokens = segWords[idx];
    const take = Math.max(0, Math.min(tokens.length, remaining));
    remaining -= take;
    const part = tokens.slice(0, take).join('');
    return { ...seg, part, full: take === tokens.length && take > 0 };
  });
}

// Live animated RAG + DuckDB SQL workspace simulation (composer typing -> send -> file scan -> word-by-word answer -> SQL chart)
export const CorpusLiveDemoWindow: React.FC = () => {
  const [t, setT] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setT(13.5);
      return;
    }
    let raf = 0;
    let lastNow = performance.now();
    let visible = true;

    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      lastNow = performance.now();
    });
    if (hostRef.current) io.observe(hostRef.current);

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      if (visible) {
        elapsedRef.current = (elapsedRef.current + dt) % LOOP_SECONDS;
        setT(elapsedRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const renderedAnswer = streamWordsByProgress(HERO_DEMO_DATA.answerSegments, TIMINGS.answer, t);
  const isTypingQ1 = t >= TIMINGS.typeQ1[0] && t < TIMINGS.sendQ1;
  const q1Sent = t >= TIMINGS.sendQ1;
  const isScanning = t >= TIMINGS.retrieve[0] && t < TIMINGS.answer[0];
  const isAnswering = t >= TIMINGS.answer[0] && t < TIMINGS.answer[1];
  const isTypingQ2 = t >= TIMINGS.typeQ2[0] && t < TIMINGS.sendQ2;
  const q2Sent = t >= TIMINGS.sendQ2;

  const composerText = isTypingQ1
    ? sliceProgress(HERO_DEMO_DATA.q1, TIMINGS.typeQ1, t)
    : isTypingQ2
      ? sliceProgress(HERO_DEMO_DATA.q2, TIMINGS.typeQ2, t)
      : '';
  const sendPulse =
    (t >= TIMINGS.typeQ1[1] - 0.15 && t < TIMINGS.sendQ1 + 0.12) ||
    (t >= TIMINGS.typeQ2[1] - 0.15 && t < TIMINGS.sendQ2 + 0.12);

  const citedIds = new Set(renderedAnswer.filter((s) => s.cite && s.part).map((s) => s.cite));
  const activeScanIdx = isScanning ? Math.floor(((t - TIMINGS.retrieve[0]) / 0.4) % HERO_DEMO_DATA.sources.length) : -1;
  const isSourceLit = (idx: number) =>
    (isScanning && idx === activeScanIdx) ||
    (t >= TIMINGS.answer[0] && t < TIMINGS.typeQ2[0] + 1.2 && (idx === 1 ? citedIds.has(1) : idx === 2 && citedIds.has(2)));

  const sourceScores = ['0.84', '0.96', '0.93'];
  const barScale = Math.max(0, Math.min(1, (t - TIMINGS.bars[0]) / (TIMINGS.bars[1] - TIMINGS.bars[0])));
  const maxBar = Math.max(...HERO_DEMO_DATA.bars.map((b) => b.v));

  const stage =
    t < TIMINGS.sendQ1
      ? 'typing'
      : isScanning
        ? 'retrieving'
        : isAnswering
          ? 'streaming'
          : t < TIMINGS.sendQ2
            ? 'cited'
            : t < TIMINGS.bars[0]
              ? 'running sql'
              : 'live';

  const loopPct = (t / LOOP_SECONDS) * 100;

  return (
    <div
      ref={hostRef}
      data-surface="box"
      className={`relative overflow-hidden rounded-[18px] border border-[var(--line-2)] bg-[var(--card)] shadow-[0_28px_70px_rgba(0,0,0,0.55)] transition-opacity duration-500 lg:rotate-[0.75deg] ${
        t > LOOP_SECONDS - 0.55 ? 'opacity-45' : 'opacity-100'
      }`}
    >
      {/* Subtle live progress bar along top edge */}
      <div aria-hidden="true" className="h-[2px] w-full bg-white/5">
        <div
          className="h-full bg-gradient-to-r from-[var(--brand)] via-[var(--brand-yellow)] to-[#14b88e] transition-[width] duration-75"
          style={{ width: `${loopPct}%` }}
        />
      </div>

      {/* Window Title Bar */}
      <div className="flex items-center gap-2 border-b border-[var(--line)] bg-[var(--bg-2)] px-4 py-2">
        <span className="size-2.5 rounded-full bg-[#ff5f57]/75" />
        <span className="size-2.5 rounded-full bg-[#febc2e]/75" />
        <span className="size-2.5 rounded-full bg-[#28c840]/75" />
        <span className="ml-2 font-mono-code text-[11px] text-[var(--muted)]">
          corpus · 3 documents · 1 table
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-[var(--brand)]">
          <span className="size-1.5 rounded-full bg-[#14b88e] motion-safe-live-dot" />
          {stage}
        </span>
      </div>

      {/* Body Grid */}
      <div className="grid gap-3 p-3 sm:grid-cols-[0.86fr_1.14fr]">
        {/* Left: Active File Index & Retrieved Passages */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1 font-mono-code text-[10px] uppercase tracking-wider text-[var(--muted)]">
            <span>Indexed Files</span>
            <span className="text-[#14b88e]">{isScanning ? 'scanning...' : 'local ready'}</span>
          </div>
          {HERO_DEMO_DATA.sources.map((src, idx) => {
            const lit = isSourceLit(idx);
            const showCite = !isScanning && lit && (idx === 1 || idx === 2);
            return (
              <div
                key={idx}
                style={{
                  transform: lit ? 'translateX(4px)' : 'translateX(0px)',
                }}
                className={`relative overflow-hidden rounded-xl border p-2.5 text-xs transition-all duration-300 ${
                  lit
                    ? 'border-[var(--brand)]/60 bg-[var(--brand-soft)]/55 shadow-[0_6px_18px_rgba(184,203,250,0.12)]'
                    : 'border-[var(--line)] bg-[var(--well)]'
                } ${isScanning ? 'la-scan-sheen' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-semibold text-[var(--brand-2)]">
                    <FileText className="size-3 opacity-80" />
                    {src.doc}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {lit && (
                      <span className="font-mono-code text-[9px] text-[var(--brand)]">{sourceScores[idx]}</span>
                    )}
                    {showCite && (
                      <span className="la-pop inline-flex size-4 items-center justify-center rounded-full bg-[var(--brand-yellow)] font-mono-code text-[9px] font-bold text-[#0f0f0f]">
                        {idx}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-1 leading-snug text-[var(--ink-2)]">{src.text}</p>
              </div>
            );
          })}
        </div>

        {/* Right: Live Chat Stream + Composer Bar */}
        <div className="flex min-h-[268px] flex-col justify-between gap-2.5 text-xs">
          <div className="flex flex-col gap-2">
            {q1Sent && (
              <div className="la-in self-end rounded-xl rounded-tr-sm border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 text-[var(--foreground)]">
                {HERO_DEMO_DATA.q1}
              </div>
            )}

            {isScanning && (
              <div className="la-in flex w-fit items-center gap-1.5 rounded-xl rounded-tl-sm border border-[var(--line)] bg-[var(--well)] px-3 py-2 font-mono-code text-[10px] text-[var(--muted)]">
                <span className="size-1.5 animate-bounce rounded-full bg-[var(--brand)] [animation-delay:-0.2s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-[var(--brand)] [animation-delay:-0.1s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-[var(--brand)]" />
                <span className="ml-1">Searching 3 local files…</span>
              </div>
            )}

            {t >= TIMINGS.answer[0] && (
              <div className="la-in rounded-xl rounded-tl-sm border border-[var(--line)] bg-[var(--well)] p-2.5 leading-relaxed text-[var(--ink-2)]">
                {renderedAnswer.map((seg, i) =>
                  seg.part ? (
                    <span
                      key={i}
                      className={
                        seg.cite
                          ? 'rounded bg-[var(--brand-soft)] px-1 py-0.5 text-[var(--foreground)] underline decoration-[var(--brand)]/60 underline-offset-2'
                          : ''
                      }
                    >
                      {seg.part}
                      {seg.cite && seg.full && (
                        <sup className="la-pop ml-0.5 inline-flex size-3.5 items-center justify-center rounded-full bg-[var(--brand)] font-mono-code text-[8px] font-bold text-[var(--on-brand)]">
                          {seg.cite}
                        </sup>
                      )}
                    </span>
                  ) : null
                )}
                {isAnswering && (
                  <span className="ml-0.5 inline-block h-3.5 w-1 animate-[blink-caret_0.75s_infinite] rounded-xs bg-[var(--brand-yellow)] align-middle" />
                )}
              </div>
            )}

            {q2Sent && (
              <div className="la-in self-end rounded-xl rounded-tr-sm border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 text-[var(--foreground)]">
                {HERO_DEMO_DATA.q2}
              </div>
            )}

            {t >= TIMINGS.sql[0] && (
              <div className="la-in rounded-xl border border-[var(--line)] bg-[#0f0f0f] p-2.5">
                <div className="mb-1 flex items-center justify-between font-mono-code text-[9px] text-[var(--muted)]">
                  <span>DuckDB-WASM</span>
                  <span className="text-[#14b88e]">38 ms · 169 rows</span>
                </div>
                <code className="block font-mono-code text-[10px] leading-relaxed text-[var(--brand-yellow)]">
                  {sliceProgress(HERO_DEMO_DATA.sql, TIMINGS.sql, t)}
                </code>
                <div className="mt-2 flex flex-col gap-1">
                  {HERO_DEMO_DATA.bars.map((b) => (
                    <div key={b.k} className="grid grid-cols-[68px_1fr_36px] items-center gap-2 font-mono-code text-[10px]">
                      <span className="truncate text-[var(--muted)]">{b.k}</span>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[var(--brand-yellow)] to-[var(--brand-blue)] transition-all duration-100"
                          style={{ width: `${(b.v / maxBar) * 100 * barScale}%` }}
                        />
                      </div>
                      <span className="text-right tabular-nums text-[var(--ink-2)]">{(b.v * barScale).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Simulated Chat Composer */}
          <div className="flex items-center gap-2 rounded-xl border border-[var(--line-2)] bg-[#111111] px-3 py-1.5">
            <span className="flex-1 truncate font-sans text-[11px] text-[var(--foreground)]">
              {composerText ? (
                <>
                  {composerText}
                  <span className="ml-0.5 inline-block h-3 w-0.5 animate-[blink-caret_0.75s_infinite] bg-[var(--brand)] align-middle" />
                </>
              ) : (
                <span className="text-[var(--muted)]">Ask about your files or tables…</span>
              )}
            </span>
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full transition-all duration-200 ${
                sendPulse
                  ? 'scale-90 bg-[var(--brand-yellow)] text-[#0f0f0f]'
                  : composerText
                    ? 'bg-white text-[#0f0f0f]'
                    : 'bg-white/10 text-[var(--muted)]'
              }`}
            >
              <ArrowUp className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Monochrome (black & white) brand SVG icons for the 7 local-first browser engines
const EngineLogo: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'gemma':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M12 1.5C12.7 7.2 16.8 11.3 22.5 12C16.8 12.7 12.7 16.8 12 22.5C11.3 16.8 7.2 12.7 1.5 12C7.2 11.3 11.3 7.2 12 1.5Z" />
        </svg>
      );
    case 'webgpu':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M2 5.5L8.2 18.5L12 10.6L15.8 18.5L22 5.5H18.1L15.6 11.2L12 4L8.4 11.2L5.9 5.5H2Z" />
        </svg>
      );
    case 'webllm':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
          <polygon points="12 2.5 20.2 7.25 20.2 16.75 12 21.5 3.8 16.75 3.8 7.25" />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
          <path d="M12 2.5v6.8M20.2 7.25l-5.9 3.4M3.8 7.25l5.9 3.4" />
        </svg>
      );
    case 'transformers':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none" />
          <path d="M8.5 14.3c1 1.6 2.2 2.2 3.5 2.2s2.5-.6 3.5-2.2" strokeLinecap="round" />
        </svg>
      );
    case 'duckdb':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-2.6 13.8a3.8 3.8 0 1 1 0-7.6 3.8 3.8 0 0 1 0 7.6Zm7.6-2.3h-2.8a1.5 1.5 0 0 1 0-3H17a1.5 1.5 0 0 1 0 3Z" />
        </svg>
      );
    case 'echarts':
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-current" aria-hidden="true">
          <rect x="3" y="13" width="4" height="8" rx="1" />
          <rect x="10" y="8" width="4" height="13" rx="1" />
          <rect x="17" y="4" width="4" height="17" rx="1" />
        </svg>
      );
    case 'react':
    default:
      return (
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
        </svg>
      );
  }
};

const BUILT_WITH_LOGOS = [
  { id: 'gemma', name: 'Gemma 4', badge: 'WebGPU LLM' },
  { id: 'webgpu', name: 'WebGPU', badge: 'Shader Compute' },
  { id: 'webllm', name: 'WebLLM', badge: 'On-Device MLC' },
  { id: 'transformers', name: 'Transformers.js', badge: 'MiniLM 384d' },
  { id: 'duckdb', name: 'DuckDB-WASM', badge: 'In-Browser SQL' },
  { id: 'echarts', name: 'ECharts', badge: 'Auto-Profiling' },
  { id: 'react', name: 'React 19', badge: 'View Transitions' },
];

const EngineRibbon: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLUListElement>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    let raf = 0;
    let offset = 0;
    let lastNow = performance.now();
    const speedPxPerSec = 54;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      const track = trackRef.current;
      const group = groupRef.current;
      if (track && group && !pausedRef.current) {
        const groupWidth = group.getBoundingClientRect().width;
        if (groupWidth > 0) {
          offset = (offset + speedPxPerSec * dt) % groupWidth;
          track.style.transform = `translate3d(${-offset}px, 0, 0)`;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="corpus-ribbon-mask w-full overflow-hidden py-1"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {[0, 1, 2].map((copyIdx) => (
          <ul
            key={copyIdx}
            ref={copyIdx === 0 ? groupRef : undefined}
            aria-hidden={copyIdx > 0}
            className="flex shrink-0 items-center gap-4 pr-4"
          >
            {BUILT_WITH_LOGOS.map((item) => (
              <li
                key={`${copyIdx}-${item.id}`}
                className="flex shrink-0 items-center gap-2.5 rounded-full border border-[var(--line)] bg-[var(--card)]/75 px-4 py-2 text-sm font-semibold text-white/90 transition-colors hover:border-white/35 hover:bg-white/[0.06] hover:text-white"
              >
                <span className="grid size-6 place-items-center rounded-full bg-white/10 text-white">
                  <EngineLogo id={item.id} />
                </span>
                <span className="whitespace-nowrap">{item.name}</span>
                <span className="font-mono-code text-[10px] font-normal whitespace-nowrap text-[var(--muted)]">
                  {item.badge}
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
};

const LAPTOP_SCREEN_MATRIX =
  'matrix3d(0.43864167, -0.06750000, 0.00000000, -0.00011667, -0.00000000, 0.42400000, 0.00000000, 0.00000000, 0.00000000, 0.00000000, 1.00000000, 0.00000000, 298.50000000, 173.50000000, 0.00000000, 1.00000000)';

const HeroLaptopShowcase: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.72);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setScale(w / 1000);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/3] w-full max-w-[min(820px,calc((100dvh-7.5rem)*1.333))] overflow-hidden bg-transparent"
    >
      {/* Fixed 1000×750 virtual coordinate stage scaled smoothly to container width */}
      <div
        className="absolute top-0 left-0 h-[750px] w-[1000px] origin-top-left will-change-transform"
        style={{ transform: `scale(${scale})` }}
      >
        {/* Live looping video perspective-warped onto the exact visible MacBook Pro LCD plane */}
        <div
          className="absolute top-0 left-0 z-0 h-[750px] w-[1000px] origin-top-left overflow-hidden bg-[#0b0e14] px-[12px] pt-[26px] pb-[8px]"
          style={{ transform: LAPTOP_SCREEN_MATRIX }}
        >
          <video
            src="./videos/corpus-hero-pipeline-loop.mp4?v=2"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label="Corpus local-first pipeline demo playing live on a MacBook Pro screen"
            className="h-full w-full object-contain object-center"
          />
          {/* Subtle realistic glass reflection sheen across the display */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(125deg, rgba(184,203,250,0.1) 0%, rgba(255,255,255,0.025) 34%, transparent 54%)',
            }}
          />
        </div>

        {/* Transparent-background MacBook Pro + ribbed stand foreground frame */}
        <img
          src="./images/corpus-hero-laptop-frame.png"
          alt="MacBook Pro displaying the live Corpus document and table query pipeline"
          className="pointer-events-none relative z-10 block h-[750px] w-[1000px] select-none object-cover"
          draggable={false}
        />
      </div>
    </div>
  );
};

export const HeroSection: React.FC<{
  onTrySamples: (origin: { x: number; y: number }) => void;
  onUseOwnFiles: (origin: { x: number; y: number }) => void;
  onAskOrb: (origin: { x: number; y: number }) => void;
  tourOpen: boolean;
  onCloseTour: () => void;
}> = ({ onTrySamples, onUseOwnFiles, onAskOrb, tourOpen, onCloseTour }) => {
  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseTour();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen, onCloseTour]);

  return (
    <section
      id="top"
      data-grid="bottom"
      className="page-column relative flex flex-col pb-6 md:pb-8"
    >
      {/* Ambient Radial Glow matching ProductLab Yellow + Periwinkle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[520px] w-screen -translate-x-1/2"
        style={{
          background:
            'radial-gradient(42% 52% at 72% 30%, rgba(184,203,250,0.16), transparent 70%), radial-gradient(32% 42% at 20% 15%, rgba(255,254,115,0.12), transparent 70%)',
        }}
      />

      {/* Clean 2-column Hero inside .page-column: zero text overlap, laptop sits flush on the EngineRibbon divider */}
      <div className="grid items-center gap-2 pt-2 lg:min-h-[calc(100dvh-5.5rem)] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-end lg:gap-4 lg:pt-0">
        {/* Left Editorial Hero Copy (contents on mobile so laptop sits between heading and CTAs) */}
        <div className="contents lg:relative lg:z-10 lg:flex lg:flex-col lg:items-start lg:justify-center lg:self-center lg:py-10">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
            data-surface="box"
            className="hidden items-center gap-2.5 rounded-full border border-[var(--line-2)] bg-[var(--card)]/90 px-3.5 py-1.5 font-mono-code text-xs text-[var(--ink-2)] shadow-sm backdrop-blur-sm lg:inline-flex"
          >
            <span className="size-2 rounded-full bg-[var(--brand-red)] shadow-[0_0_10px_var(--brand-red)] motion-safe-live-dot" />
            <span>RAG + DuckDB analytics · Gemma 4 on your device</span>
          </motion.div>

          <motion.h1
            initial={{ y: '-0.35em', opacity: 0 }}
            animate={{ y: '0em', opacity: 1 }}
            transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
            data-surface="text"
            data-cap="0.02"
            data-ball-start="0.22"
            className="order-1 mt-1 font-heading-stan text-[clamp(2.1rem,4.2vw,3.75rem)] leading-[1.05] tracking-[-0.02em] text-[var(--foreground)] lg:order-none lg:mt-4"
          >
            Search your documents, query your tables.
          </motion.h1>

          <motion.p
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.8, ease: EDITORIAL_EASE }}
            data-surface="text"
            className="mt-4 hidden max-w-xl text-base leading-relaxed text-[var(--ink-2)] md:text-[1.05rem] lg:block"
          >
            Drop in reports, specs and CSV or Parquet files. Corpus answers across all of them with
            citations, compares documents side by side, and turns questions about your tables into
            SQL — all inside your browser.
          </motion.p>

          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.8, ease: EDITORIAL_EASE }}
            className="order-3 mt-2 flex flex-wrap items-center justify-center gap-3 lg:order-none lg:mt-5 lg:justify-start"
          >
            <button
              type="button"
              data-surface="box"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onTrySamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--brand-blue)] px-6 text-sm font-bold text-[#0f0f0f] transition-all hover:-translate-y-0.5 hover:bg-[var(--brand-blue)]/85"
            >
              <span>Try it with samples</span>
              <ArrowRight className="size-4" />
            </button>
            <button
              type="button"
              data-surface="box"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onUseOwnFiles({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--line-2)] bg-[#0f0f0f]/60 px-6 text-sm font-bold text-[var(--foreground)] backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[var(--foreground)] hover:bg-[var(--card)]"
            >
              <Upload className="size-4" />
              <span>Use my own files</span>
            </button>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.7 }}
            className="order-4 mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1.5 font-mono-code text-xs text-[var(--muted)] lg:order-none lg:mt-4 lg:justify-start lg:gap-x-6"
          >
            {['No sign-up', 'No API key needed', 'Open source'].map((pt) => (
              <li key={pt} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-[var(--brand)]" />
                <span>{pt}</span>
              </li>
            ))}
          </motion.ul>
        </div>

        {/* Right Unboxed MacBook Pro Showcase — raised on mobile, flush to bottom divider on desktop */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.9, ease: EDITORIAL_EASE }}
          className="order-2 relative z-0 -mt-2 flex w-full items-end justify-center self-end lg:order-none lg:mt-0 lg:justify-end"
          data-ball-start="0.86"
        >
          <HeroLaptopShowcase />
        </motion.div>
      </div>

      {/* Fullscreen Walkthrough Modal Dialog (triggered by top nav Walkthrough button) */}
      {tourOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Corpus interactive architecture walkthrough"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={onCloseTour}
        >
          <div
            className="relative max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0f0f0f] p-4 shadow-2xl sm:p-6 md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close walkthrough"
              onClick={onCloseTour}
              className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="size-5" />
            </button>
            <div className="mb-4 flex items-center gap-3">
              <span className="size-2.5 rounded-full bg-[var(--brand-red)] motion-safe-live-dot" />
              <span className="font-mono-code text-xs uppercase tracking-widest text-[var(--brand-yellow)]">
                Interactive Pipeline Playback
              </span>
            </div>
            <CorpusLiveDemoWindow />
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
              <p className="text-sm text-[var(--muted)]">
                All document chunking, MiniLM embedding, hybrid ranking, and SQL execution happen locally inside your browser tab.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onCloseTour();
                  onTrySamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--brand-blue)] px-5 text-sm font-semibold text-[#0f0f0f] hover:bg-[var(--brand-blue)]/85"
              >
                <span>Open live workspace</span>
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Animated Monochrome Ribbon Strip — sits cleanly right below the hero */}
      <div data-grid="top" className="flex flex-col items-center gap-4 pt-8 pb-2 md:pt-10">
        <p data-surface="text" className="text-center font-mono-code text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
          Powered by local-first browser engines
        </p>
        <EngineRibbon />
      </div>

      {/* Physics-driven Rolling Corpus Orbs */}
      <PhysicsOrbLayer id="hero" count={2} fromAbovePage onAsk={onAskOrb} />
    </section>
  );
};
