import React, { useEffect, useRef, useState } from 'react';
import {
  type MotionValue,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Cpu,
  Database,
  ExternalLink,
  EyeOff,
  FileCode2,
  FileText,
  FolderGit2,
  Github,
  HardDrive,
  Key,
  Laptop,
  Layers,
  Lock,
  MessageSquare,
  Minus,
  Plus,
  ServerOff,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Upload,
  WifiOff,
} from 'lucide-react';
import { PhysicsOrbLayer } from './BotAvatar';
import { CalligraphicWordmark, CorpusGlitchLogo } from './CorpusMark';
import { EDITORIAL_EASE, RevealBlock, revealMotionProps } from './EditorialGrid';
import { ScrollChatStory } from './ScrollChatStory';
import {
  CORPUS_CARD_WARM_ANCHORS,
  CORPUS_CHAT_LIGHT_ANCHORS,
  CORPUS_ORBITAL_PALETTES,
  CORPUS_PERSONA_PALETTES,
  MeshAnchor,
  WebGLMesh,
  seededAnchors,
  useWebGLSnapshot,
} from './WebGLMesh';

const StaticSeedOrb: React.FC<{
  section: string;
  index: number;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}> = ({ section, index, size = 128, className = '', style }) => {
  const anchors = seededAnchors(section, index);
  const url = useWebGLSnapshot(`${section}-${index}`, anchors, 140.713, size);
  return (
    <div
      className={`rounded-full bg-cover ${className}`}
      style={{
        ...style,
        backgroundColor: anchors[0].color,
        backgroundImage: url ? `url(${url})` : undefined,
      }}
    />
  );
};

// 1. Persona Grid ("Who builds with Corpus?")
const PERSONAS = [
  {
    title: 'Data Engineers',
    image: './images/personas/data-engineer.png',
    icon: Database,
    accent: '#14b88e',
    accentBg: 'rgba(20, 184, 142, 0.34)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #10b981 0%, #065f46 58%, #071915 100%)',
    text: 'Profile CSV, Parquet, and JSON extracts in milliseconds with DuckDB-WASM and emit dbt schema.yml data contracts before pushing to CI.',
  },
  {
    title: 'Product Analysts',
    image: './images/personas/product-analyst.png',
    icon: BarChart3,
    accent: '#60a5fa',
    accentBg: 'rgba(96, 165, 250, 0.34)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #3b82f6 0%, #1d4ed8 58%, #0b1633 100%)',
    text: 'Ask questions across messy tables in plain English, inspect the generated SQL, tweak filters, and re-run queries locally with zero warehouse lag.',
  },
  {
    title: 'Security & Legal Teams',
    image: './images/personas/security-legal.png',
    icon: ShieldCheck,
    accent: '#a78bfa',
    accentBg: 'rgba(167, 139, 250, 0.36)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #8b5cf6 0%, #5b21b6 58%, #1a0f33 100%)',
    text: 'Query confidential RFPs, incident postmortems, and compliance policies completely offline — zero files ever leave your browser tab.',
  },
  {
    title: 'ML & RAG Builders',
    image: './images/personas/ml-builder.png',
    icon: Cpu,
    accent: '#f472b6',
    accentBg: 'rgba(244, 114, 182, 0.34)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #ec4899 0%, #9d174d 58%, #290a1b 100%)',
    text: 'Benchmark BM25 keyword, MiniLM 384d vector, and Hybrid + MMR retrieval live on golden question sets with transparent hit@1 and MRR scores.',
  },
  {
    title: 'Technical Writers',
    image: './images/personas/technical-writer.png',
    icon: FileText,
    accent: '#fbbf24',
    accentBg: 'rgba(251, 191, 36, 0.34)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #f59e0b 0%, #b45309 58%, #261605 100%)',
    text: 'Compare architectural specs side by side (v1 vs v2) with per-document evidence retrieval so neither file crowds the other out.',
  },
  {
    title: 'Solo Builders',
    image: './images/personas/solo-builder.png',
    icon: Terminal,
    accent: '#34d399',
    accentBg: 'rgba(52, 211, 153, 0.34)',
    hoverGradient: 'radial-gradient(circle at 50% 42%, #06b6d4 0%, #0e7490 58%, #071e26 100%)',
    text: 'Run Gemma 4 or Qwen3 locally via WebGPU, plug in your own AI Studio / Groq / Claude key, or work in 0 MB Instant mode anywhere.',
  },
];

const PersonaAvatarCard: React.FC<{
  image: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
  accent: string;
  accentBg: string;
  hoverGradient: string;
}> = ({ image, title, Icon, accent, accentBg, hoverGradient }) => (
  <div data-surface="box" className="relative size-32 shrink-0 md:size-40">
    <div
      className="relative isolate size-full overflow-hidden rounded-full border border-white/15 bg-[#121214] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-500 ease-out group-hover:scale-[1.05] group-hover:border-[var(--persona-accent)] group-hover:shadow-[0_0_32px_var(--persona-bg)]"
      style={{ ['--persona-accent' as string]: accent, ['--persona-bg' as string]: accentBg }}
    >
      {/* Hover-only colored backdrop behind the person silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 scale-75 rounded-full opacity-0 transition-all duration-500 ease-out group-hover:scale-100 group-hover:opacity-100"
        style={{ background: hoverGradient }}
      />
      <img
        src={image}
        alt={title}
        className="relative z-10 size-full object-cover mix-blend-lighten grayscale-[65%] brightness-105 contrast-105 transition-all duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 group-hover:brightness-115 group-hover:contrast-110"
        loading="eager"
      />
    </div>
    <span
      aria-hidden="true"
      className="absolute right-0 bottom-0 z-20 grid size-10 place-items-center rounded-full border border-white/20 bg-[#171717] text-[var(--brand-yellow)] shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:border-[var(--persona-accent)] group-hover:bg-[var(--persona-accent)] group-hover:text-[#0f0f0f] group-hover:shadow-[0_0_20px_var(--persona-bg)] md:size-11"
      style={{ ['--persona-accent' as string]: accent, ['--persona-bg' as string]: accentBg }}
    >
      <Icon className="size-4 md:size-5" />
    </span>
  </div>
);

export const PersonaGrid: React.FC<{ onAsk: (o: { x: number; y: number }) => void }> = ({ onAsk }) => (
  <section aria-labelledby="who-builds" className="page-column relative">
    <div data-grid="top" className="pt-section">
      <motion.h2
        {...revealMotionProps(0)}
        id="who-builds"
        data-surface="text"
        data-cap="0.02"
        data-ball-start="0.85"
        className="heading-section max-w-4xl"
      >
        Who builds with Corpus?
      </motion.h2>
    </div>

    <motion.ul
      {...revealMotionProps(1)}
      data-grid="bottom"
      className="mt-section grid gap-x-10 md:grid-cols-2 lg:grid-cols-3"
    >
      {PERSONAS.map((item) => (
        <li
          key={item.title}
          data-grid="top left"
          className="group flex flex-col gap-6 px-4 pt-8 pb-12 md:px-0 md:pb-16"
        >
          <PersonaAvatarCard
            image={item.image}
            title={item.title}
            Icon={item.icon}
            accent={item.accent}
            accentBg={item.accentBg}
            hoverGradient={item.hoverGradient}
          />
          <div className="flex flex-col gap-3">
            <h3 data-surface="text" className="heading-card text-[var(--foreground)] transition-colors duration-300 group-hover:text-white">
              {item.title}
            </h3>
            <p className="body text-[var(--ink-2)]">{item.text}</p>
          </div>
        </li>
      ))}
    </motion.ul>

    <PhysicsOrbLayer id="audience" count={1} fromAbovePage={false} still onAsk={onAsk} />
  </section>
);

// 2. Expectations Sequential Scroll-Driven Accordion + 4 Transparent Workflow Illustrations
const EXPECTATION_ITEMS = [
  {
    title: 'From static files to cited answers',
    image: './images/workflow/cited-answers.png',
    alt: 'Static files transforming into cited answers',
    text: 'Every document you drop is parsed page-by-page without crossing page boundaries. Claims in answers carry clickable citation chips that highlight the exact supporting sentence.',
  },
  {
    title: 'Hybrid retrieval you can actually inspect',
    image: './images/workflow/hybrid-retrieval.png',
    alt: 'Hybrid BM25 and vector retrieval lenses',
    text: 'Corpus combines BM25 exact keyword matching with 384-dimensional MiniLM vector similarity and MMR diversity — and shows every chunk score live in the Pipeline panel.',
  },
  {
    title: 'Plain English to editable SQL',
    image: './images/workflow/editable-sql.png',
    alt: 'Plain English query to editable SQL and chart',
    text: 'CSV, Parquet, and JSON files load directly into an in-browser SQL engine. Ask in natural language, inspect the generated query, edit it, and visualize results immediately.',
  },
  {
    title: 'Automated profiling & dbt data contracts',
    image: './images/workflow/profiling-dbt.png',
    alt: 'Automated data profiling and dbt schema contract shield',
    text: 'Every table is profiled on load for cardinality, IQR outliers, and unique-key candidates, then exported as a ready-to-paste dbt schema.yml contract.',
  },
];

export const ExpectationsAccordion: React.FC = () => {
  const outerRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);

  useEffect(() => {
    const syncScroll = () => {
      if (window.innerWidth < 1024) return;
      const outer = outerRef.current;
      const sticky = stickyRef.current;
      if (!outer || !sticky) return;
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 96;
      const rect = outer.getBoundingClientRect();
      const travel = Math.max(1, rect.height - sticky.offsetHeight);
      const p = Math.min(0.9999, Math.max(0, (stickyTop - rect.top) / travel));
      const count = EXPECTATION_ITEMS.length;
      const scaled = p * count;
      const idx = Math.min(count - 1, Math.floor(scaled));
      setActive(idx);
      setStepProgress(scaled - idx);
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll);
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, []);

  const jumpToItem = (idx: number) => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    if (window.innerWidth < 1024 || !outer || !sticky) {
      setActive(idx);
      return;
    }
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 96;
    const travel = Math.max(1, outer.offsetHeight - sticky.offsetHeight);
    const outerDocTop = window.scrollY + outer.getBoundingClientRect().top;
    const targetP = (idx + 0.15) / EXPECTATION_ITEMS.length;
    window.scrollTo({ top: outerDocTop - stickyTop + targetP * travel, behavior: 'smooth' });
  };

  return (
    <section
      ref={outerRef}
      aria-labelledby="expectations"
      className="page-column relative lg:h-[280vh]"
    >
      <div
        ref={stickyRef}
        className="flex flex-col justify-center bg-[var(--background)] py-6 lg:sticky lg:top-20 lg:py-4"
      >
        <div data-grid="top" className="pt-2">
          <h2 id="expectations" className="heading-section max-w-4xl">
            What changes in your workflow?
          </h2>
        </div>

        <div
          data-grid="top bottom"
          className="mt-5 grid items-start gap-6 lg:grid-cols-[1fr_1fr] lg:items-center"
        >
          <ul className="flex flex-col">
            {EXPECTATION_ITEMS.map((item, idx) => {
              const open = idx === active;
              return (
                <li
                  key={item.title}
                  data-grid="bottom"
                  data-grid-span="start"
                  className="relative px-3 py-4 md:py-5 lg:px-0 lg:pr-10"
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => jumpToItem(idx)}
                      className={`heading-card max-w-xl text-left outline-none transition-colors ${
                        open ? 'text-[var(--foreground)]' : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                      }`}
                    >
                      {item.title}
                    </button>
                  </h3>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                      open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pt-2.5 body text-[var(--ink-2)] max-w-2xl">
                        <p>{item.text}</p>
                      </div>
                    </div>
                  </div>
                  {open && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 origin-left bg-[var(--brand-blue)] transition-transform duration-100"
                      style={{ transform: `scaleX(${Math.max(0.08, stepProgress)})` }}
                    />
                  )}
                </li>
              );
            })}
          </ul>

          {/* Preloaded Stacked 3D Illustration Stage — instant crossfade with zero delay on fast scroll */}
          <div data-grid="left" className="flex items-center justify-center self-start py-2 lg:-mt-6 lg:py-0">
            <div className="relative flex h-[220px] w-full max-w-[360px] items-center justify-center sm:h-[280px] lg:h-[min(380px,calc(100dvh-15rem))] lg:max-w-[400px]">
              {EXPECTATION_ITEMS.map((item, idx) => {
                const isCurrent = idx === active;
                return (
                  <img
                    key={item.image}
                    src={item.image}
                    alt={item.alt}
                    loading="eager"
                    decoding="sync"
                    aria-hidden={!isCurrent}
                    className={`absolute inset-0 m-auto max-h-full max-w-full object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.5)] transition-[opacity,transform] duration-200 ease-out will-change-[opacity,transform] ${
                      isCurrent
                        ? 'z-10 scale-100 translate-y-0 opacity-100'
                        : 'pointer-events-none z-0 scale-95 translate-y-2 opacity-0'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const AutoProgressAccordion: React.FC<{
  id: string;
  heading: React.ReactNode;
  items: Array<{ title: string; content: React.ReactNode }>;
  duration?: number;
  after?: React.ReactNode;
  onAsk?: (o: { x: number; y: number }) => void;
}> = ({ id, heading, items, duration = 8000, after, onAsk }) => {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.25 });
  const [active, setActive] = useState<number | null>(0);
  const [paused, setPaused] = useState(false);

  return (
    <section ref={ref} aria-labelledby={id} className="page-column relative">
      <div data-grid="top" className="pt-section">
        <motion.h2
          {...revealMotionProps(0)}
          id={id}
          data-surface={onAsk ? 'text' : undefined}
          data-cap="0.02"
          data-ball-start="0.8"
          className="heading-section max-w-4xl"
        >
          {heading}
        </motion.h2>
      </div>

      <motion.div
        {...revealMotionProps(1)}
        data-grid="top bottom"
        className="mt-section grid"
      >
        <ul
          className="flex flex-col"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {items.map((item, idx) => {
            const open = idx === active;
            return (
              <li
                key={item.title}
                data-grid="bottom"
                data-grid-span="start"
                className="relative px-3 py-7 last:grow md:px-0 md:py-10"
              >
                <h3 data-surface={onAsk ? 'text' : undefined}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setActive((prev) => (prev === idx ? null : idx))}
                    className="heading-card flex w-full items-center justify-between gap-4 text-left text-[var(--foreground)] outline-none transition-colors hover:text-[var(--brand)] focus-visible:underline"
                  >
                    <span className="max-w-xl">{item.title}</span>
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-full border border-[var(--line-2)] text-[var(--ink-2)] transition-colors"
                    >
                      {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
                    </span>
                  </button>
                </h3>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                    open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="pt-4 body text-[var(--ink-2)] max-w-2xl">{item.content}</div>
                  </div>
                </div>
                {open && (
                  <div
                    key={active}
                    aria-hidden="true"
                    className="switcher-progress absolute inset-x-0 bottom-0 h-1 origin-left bg-[var(--brand)]"
                    style={{
                      ['--progress-duration' as string]: `${duration}ms`,
                      animationPlayState: !inView || paused ? 'paused' : 'running',
                    }}
                    onAnimationEnd={() => setActive((prev) => (prev === null ? null : (prev + 1) % items.length))}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </motion.div>

      {after}
      {onAsk && <PhysicsOrbLayer id={id} count={1} fromAbovePage={false} still onAsk={onAsk} />}
    </section>
  );
};

// 3. Metrics Grid ("Measured, not claimed.") with scroll-triggered count-up numbers
interface MetricSpec {
  target: number;
  from: number;
  decimals: number;
  prefix?: string;
  suffix?: string;
  label: string;
  sub: string;
}

const METRICS: MetricSpec[] = [
  { from: 0, target: 100, decimals: 0, suffix: '%', label: 'hit@1, hybrid retrieval', sub: 'on the golden question set' },
  { from: 0, target: 1, decimals: 2, label: 'mean reciprocal rank', sub: 'vector-only scores 0.82' },
  { from: 0, target: 50, decimals: 0, prefix: '<', suffix: ' ms', label: 'typical DuckDB query', sub: 'in a Web Worker, on your machine' },
  { from: 12, target: 0, decimals: 0, label: 'servers holding your files', sub: 'IndexedDB keeps your workspace' },
];

const AnimatedMetricValue: React.FC<{ spec: MetricSpec; active: boolean }> = ({ spec, active }) => {
  const [val, setVal] = useState(spec.from);

  useEffect(() => {
    if (!active) {
      setVal(spec.from);
      return;
    }
    const duration = 1550;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(spec.from + (spec.target - spec.from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setVal(spec.target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, spec.from, spec.target]);

  const formatted = spec.decimals > 0 ? val.toFixed(spec.decimals) : Math.round(val).toString();
  return (
    <span className="mt-2 font-heading-stan text-5xl tabular-nums tracking-tight text-[var(--foreground)] md:text-6xl">
      {spec.prefix ?? ''}
      {formatted}
      {spec.suffix ?? ''}
    </span>
  );
};

export const MetricsGrid: React.FC = () => {
  const listRef = useRef<HTMLUListElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(!!entry?.isIntersecting);
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section aria-labelledby="metrics-title" className="page-column">
      <div data-grid="top" className="pt-section">
        <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[var(--brand)]">
          Measured, not claimed
        </p>
        <motion.h2 {...revealMotionProps(0)} id="metrics-title" className="heading-section mt-3">
          Built like a data platform.
        </motion.h2>
      </div>

      <ul
        ref={listRef}
        data-grid="bottom"
        className="mt-section grid gap-x-10 md:grid-cols-2 lg:grid-cols-4"
      >
        {METRICS.map((m) => (
          <li
            key={m.label}
            data-grid="top left"
            className="relative flex flex-col gap-3 px-4 pt-7 pb-12 md:px-0 md:pb-16"
          >
            <div className="h-0.5 w-14 rounded-full bg-gradient-to-r from-[var(--brand)] to-[var(--accent)]" />
            <AnimatedMetricValue spec={m} active={inView} />
            <p className="text-base font-semibold text-[var(--foreground)]">{m.label}</p>
            <p className="body-sm text-[var(--muted)]">{m.sub}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

// 4. Horizontal Drag Timeline + Matrix Toggle (`#how`)
const PIPELINE_STEPS = [
  {
    step: '01',
    tag: 'pdf.js · DuckDB · CSV',
    title: 'Ingest & Normalize',
    text: 'Documents become clean text page-by-page without losing structure; CSV, Parquet, and JSON load straight into typed local tables.',
  },
  {
    step: '02',
    tag: 'recursive · 900 / 150 overlap',
    title: 'Boundary-Aware Chunking',
    text: 'Paragraph- and sentence-aware chunks never cross page boundaries, keeping every citation exact down to the passage.',
  },
  {
    step: '03',
    tag: 'MiniLM · 384d · WebGPU',
    title: 'On-Device Embeddings',
    text: '384-dimension dense vectors computed in a Web Worker and cached in IndexedDB so refreshing costs zero compute.',
  },
  {
    step: '04',
    tag: 'BM25 + Cosine + MMR',
    title: 'Hybrid Retrieval',
    text: 'Combines semantic meaning (0.7 weight) with exact lexical terms (0.3 weight), then applies Maximal Marginal Relevance for diversity.',
  },
  {
    step: '05',
    tag: 'Intent Planner',
    title: 'Smart Query Routing',
    text: 'Detects Overview, Comparison, Lookup, or Data SQL questions automatically and routes each to its optimal retrieval strategy.',
  },
  {
    step: '06',
    tag: 'Gemma 4 · SQL · dbt',
    title: 'Grounded Synthesis',
    text: 'Generates cited markdown answers, side-by-side diff tables, interactive ECharts SQL views, and dbt schema.yml data contracts.',
  },
];

export const PipelineTimeline: React.FC = () => {
  const [tab, setTab] = useState<'slides' | 'matrix'>('slides');
  const [activeIdx, setActiveIdx] = useState(0);
  const outerRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLOListElement>(null);
  const [edgeFade, setEdgeFade] = useState({ before: false, after: true });

  const goToSlide = (idx: number, behavior: ScrollBehavior = 'smooth') => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    if (outer && sticky && tab === 'slides') {
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 96;
      const travel = Math.max(1, outer.offsetHeight - sticky.offsetHeight);
      const outerDocTop = window.scrollY + outer.getBoundingClientRect().top;
      const targetProgress = idx / Math.max(1, PIPELINE_STEPS.length - 1);
      window.scrollTo({
        top: outerDocTop - stickyTop + targetProgress * travel,
        behavior,
      });
    } else {
      const track = trackRef.current;
      const slides = track?.querySelectorAll<HTMLElement>('[data-slide]');
      const target = slides?.[idx];
      if (track && target) {
        track.scrollTo({
          left: target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2,
          behavior,
        });
      }
    }
    setActiveIdx(idx);
  };

  // Scroll-scrubbed left-to-right horizontal shift across items 1..6 while section is pinned
  useEffect(() => {
    if (tab !== 'slides') return;
    const syncFromScroll = () => {
      const outer = outerRef.current;
      const sticky = stickyRef.current;
      const track = trackRef.current;
      if (!outer || !sticky || !track) return;
      const slides = track.querySelectorAll<HTMLElement>('[data-slide]');
      if (slides.length < 2) return;

      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 96;
      const rect = outer.getBoundingClientRect();
      const travel = Math.max(1, rect.height - sticky.offsetHeight);
      const progress = Math.min(1, Math.max(0, (stickyTop - rect.top) / travel));

      const first = slides[0];
      const last = slides[slides.length - 1];
      const startLeft = first.offsetLeft - (track.clientWidth - first.offsetWidth) / 2;
      const endLeft = last.offsetLeft - (track.clientWidth - last.offsetWidth) / 2;
      track.scrollLeft = startLeft + progress * (endLeft - startLeft);
      setActiveIdx(Math.round(progress * (slides.length - 1)));
    };

    syncFromScroll();
    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);
    return () => {
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', syncFromScroll);
    };
  }, [tab]);

  // Drag-to-scroll pointer support (replicates ProductLab `sJ`)
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let drag: { x: number; left: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        drag = { x: e.clientX, left: el.scrollLeft, moved: false };
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      drag.moved = true;
      el.scrollLeft = drag.left - dx;
    };
    const onUp = () => {
      drag = null;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <section
      ref={outerRef}
      id="how"
      aria-labelledby="pipeline-heading"
      className="page-column relative scroll-mt-28"
      style={tab === 'slides' ? { height: '260vh' } : undefined}
    >
      <h2 id="pipeline-heading" className="sr-only">
        Corpus 6-stage pipeline
      </h2>
      <div
        ref={stickyRef}
        data-grid="top bottom"
        className={`flex flex-col ${
          tab === 'matrix'
            ? 'md:min-h-[34rem]'
            : 'sticky top-24 bg-[var(--background)] md:top-28 md:h-[34rem]'
        }`}
      >
          {/* Top bar: Segmented switch + Live pulse indicator */}
          <div
            data-grid="bottom"
            className="flex flex-wrap items-center justify-between gap-4 p-3"
          >
            <div
              role="group"
              aria-label="Pipeline view"
              className="inline-flex rounded-full bg-white/6 p-1 border border-[var(--line)]"
            >
              <button
                type="button"
                aria-pressed={tab === 'slides'}
                onClick={() => setTab('slides')}
                className={`h-9 rounded-full px-4 text-sm font-medium transition-colors ${
                  tab === 'slides'
                    ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                    : 'text-[var(--ink-2)] hover:text-[var(--foreground)]'
                }`}
              >
                Timeline
              </button>
              <button
                type="button"
                aria-pressed={tab === 'matrix'}
                onClick={() => setTab('matrix')}
                className={`h-9 rounded-full px-4 text-sm font-medium transition-colors ${
                  tab === 'matrix'
                    ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                    : 'text-[var(--ink-2)] hover:text-[var(--foreground)]'
                }`}
              >
                Pipeline Matrix
              </button>
            </div>

            <p className="flex items-center gap-2.5 px-2 font-mono-code text-xs text-[var(--ink-2)]">
              <span className="size-2.5 rounded-full bg-[var(--brand-red)] motion-safe-live-dot" />
              <span>LOCAL-FIRST PIPELINE · Runs 100% inside your browser</span>
            </p>
          </div>

          {/* Content area */}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {tab === 'slides' ? (
              <>
                <div
                  ref={trackRef}
                  className="scrollbar-none relative flex-1 cursor-grab overflow-x-auto active:cursor-grabbing"
                >
                  <div className="flex h-full w-max items-center gap-12 px-[calc(50%-min(320px,50%-1.5rem))] py-12 md:gap-28">
                    {PIPELINE_STEPS.map((s, idx) => (
                      <article
                        key={s.step}
                        data-slide
                        onClick={() => goToSlide(idx)}
                        className={`flex w-[min(640px,calc(100vw-3rem))] shrink-0 snap-center flex-col items-center gap-5 text-center transition-opacity duration-500 ${
                          idx === activeIdx ? 'opacity-100' : 'cursor-pointer opacity-25 hover:opacity-55'
                        }`}
                      >
                        <span className="rounded-full border border-[var(--line-2)] bg-[var(--well)] px-3.5 py-1 font-mono-code text-xs text-[var(--brand)]">
                          {s.step} · {s.tag}
                        </span>
                        <h3 className="font-heading-stan text-3xl tracking-tight text-[var(--foreground)] md:text-5xl">
                          {s.title}
                        </h3>
                        <p className="max-w-xl body text-[var(--ink-2)]">{s.text}</p>
                      </article>
                    ))}
                  </div>
                </div>

                {/* Bottom Jump Dates / Stages Strip */}
                <nav aria-label="Pipeline stages" data-grid="top" className="shrink-0 p-2">
                  <ol
                    ref={navRef}
                    onScroll={(e) =>
                      setEdgeFade({
                        before: e.currentTarget.scrollLeft > 2,
                        after:
                          e.currentTarget.scrollLeft + e.currentTarget.clientWidth <
                          e.currentTarget.scrollWidth - 2,
                      })
                    }
                    className="scrollbar-none flex justify-start gap-2 overflow-x-auto md:justify-center"
                    style={{
                      maskImage: `linear-gradient(to right, ${edgeFade.before ? 'transparent' : '#000'}, #000 3rem, #000 calc(100% - 3rem), ${edgeFade.after ? 'transparent' : '#000'})`,
                    }}
                  >
                    {PIPELINE_STEPS.map((s, idx) => (
                      <li key={s.step} className="shrink-0">
                        <button
                          type="button"
                          onClick={() => goToSlide(idx)}
                          className={`h-10 rounded-full px-4 font-mono-code text-xs whitespace-nowrap transition-colors ${
                            idx === activeIdx
                              ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                              : 'text-[var(--ink-2)] hover:bg-white/10'
                          }`}
                        >
                          {s.step} {s.title.split(' ')[0]}
                        </button>
                      </li>
                    ))}
                  </ol>
                </nav>
              </>
            ) : (
              <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {PIPELINE_STEPS.map((s, idx) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => {
                      setTab('slides');
                      setTimeout(() => goToSlide(idx, 'instant'), 0);
                    }}
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-5 text-left transition-all ${
                      idx === activeIdx
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)]/50'
                        : 'border-[var(--line)] bg-[var(--card)] hover:border-[var(--line-2)]'
                    }`}
                  >
                    <span className="font-mono-code text-xs text-[var(--brand)]">
                      {s.step} · {s.tag}
                    </span>
                    <span className="text-lg font-bold text-[var(--foreground)]">{s.title}</span>
                    <span className="text-xs leading-relaxed text-[var(--ink-2)]">{s.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
      </div>
    </section>
  );
};

// 5. Preparation / Local Stack Section (12s Accordion + 7 Tool Cards)
const PREP_ACCORDION = [
  {
    title: 'What runs on your device automatically?',
    content: (
      <p>
        Document parsing, boundary-safe chunking, MiniLM embeddings, BM25 + cosine + MMR scoring,
        SQL table profiling, and IndexedDB persistence all run directly in your browser without
        accounts or downloads.
      </p>
    ),
  },
  {
    title: 'What formats can you drop in?',
    content: (
      <ul className="list-disc space-y-2 pl-6">
        <li>Unstructured docs: PDF, DOCX, Markdown (.md), HTML, and plain text (.txt).</li>
        <li>Structured tables: CSV, Apache Parquet, and JSON arrays loaded straight into SQL.</li>
      </ul>
    ),
  },
  {
    title: 'Hardware & optional cloud keys',
    content: (
      <p>
        Any modern Chromium, Safari, or Firefox browser works in Instant mode (0 MB download). To run
        Gemma 4 E2B locally, WebGPU with ~3.5 GB GPU memory is recommended — or paste a free Google AI
        Studio / Groq / OpenRouter key stored only in your current browser tab.
      </p>
    ),
  },
];

const STACK_CARDS = [
  { name: 'WebGPU / WebLLM', badge: 'On-device', desc: 'Run Gemma 4 E2B, Qwen3 1.7B, or Gemma 3 1B directly on your GPU.', icon: Cpu },
  { name: 'DuckDB-WASM', badge: 'Free', desc: 'Execute analytical SQL over CSV, Parquet & JSON in <50 ms.', icon: Database },
  { name: 'Transformers.js', badge: 'On-device', desc: '384-dim all-MiniLM-L6-v2 embeddings cached in IndexedDB.', icon: Layers },
  { name: 'PDF.js & Markdown', badge: 'Free', desc: 'Page-preserving document parsing with inline highlight links.', icon: FileText },
  { name: 'dbt Contracts', badge: 'Free', desc: 'One-click schema.yml export with not_null, unique & accepted_values.', icon: FileCode2 },
  { name: 'BYOK Cloud APIs', badge: 'Optional', desc: 'Direct browser requests to Gemini, Groq, OpenRouter, or Claude.', icon: Terminal },
  { name: 'IndexedDB Vault', badge: 'Private', desc: 'Zero servers hold your files; clear workspace in one click.', icon: Lock },
  { name: 'ECharts Visuals', badge: 'Auto-Chart', desc: 'Auto-profiles SQL outputs into interactive bar, line, and outlier charts.', icon: BarChart3 },
  { name: 'Hybrid RAG + MMR', badge: 'On-device', desc: 'Blends BM25 exact terms with 384d cosine similarity and live score transparency.', icon: Sparkles },
];

export const PreparationSection: React.FC<{ onAsk: (o: { x: number; y: number }) => void }> = ({
  onAsk,
}) => (
  <AutoProgressAccordion
    id="preparation"
    duration={12000}
    onAsk={onAsk}
    heading={<>What runs locally in your browser?</>}
    items={PREP_ACCORDION}
    after={
      <motion.ul
        {...revealMotionProps(1)}
        data-grid="bottom"
        className="grid md:grid-cols-2 lg:grid-cols-3"
      >
        {STACK_CARDS.map((tool) => {
          const Icon = tool.icon;
          return (
            <li
              key={tool.name}
              data-grid="top left"
              className="flex flex-col gap-3 p-6 md:p-8"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                    <Icon className="size-4" />
                  </span>
                  <h3 className="text-base font-bold text-[var(--foreground)]">{tool.name}</h3>
                </div>
                <span className="rounded-full border border-[var(--line-2)] bg-[var(--well)] px-3 py-1 font-mono-code text-[11px] text-[var(--brand-2)]">
                  {tool.badge}
                </span>
              </div>
              <p className="body-sm text-[var(--ink-2)]">{tool.desc}</p>
            </li>
          );
        })}
      </motion.ul>
    }
  />
);

// 6. Models & 14-Orb Local Guarantee Wave
const PRIVACY_ORB_ICONS = [
  Lock,
  ShieldCheck,
  HardDrive,
  WifiOff,
  EyeOff,
  Key,
  Database,
  ServerOff,
  Laptop,
  Cpu,
  Shield,
  FileText,
  Layers,
  Check,
];

const DOCK_SPRING = { stiffness: 280, damping: 22, mass: 0.55 };
const DOCK_RADIUS = 135;

const GuaranteeOrb: React.FC<{
  index: number;
  wave: boolean;
  mouseX: MotionValue<number>;
}> = ({ index, wave, mouseX }) => {
  const orbRef = useRef<HTMLDivElement>(null);
  const anchors = seededAnchors('day', index);
  const url = useWebGLSnapshot(`day-${index}`, anchors, 140.713, 128);
  const Icon = PRIVACY_ORB_ICONS[index % PRIVACY_ORB_ICONS.length];

  // Continuous 0..1 magnetic proximity curve (smooth cosine falloff like macOS Dock)
  const proximity = useTransform(mouseX, (val) => {
    if (!Number.isFinite(val)) return 0;
    const el = orbRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const dist = Math.abs(val - center);
    if (dist >= DOCK_RADIUS) return 0;
    return 0.5 * (1 + Math.cos((dist / DOCK_RADIUS) * Math.PI));
  });

  const smoothProx = useSpring(proximity, DOCK_SPRING);
  const scale = useTransform(smoothProx, [0, 1], [1, 1.46]);
  const liftY = useTransform(smoothProx, [0, 1], [0, -18]);
  const sheenOpacity = useTransform(smoothProx, [0, 0.45, 1], [0, 0.25, 0.95]);
  const iconScale = useTransform(smoothProx, [0, 1], [1, 1.14]);
  const iconRotate = useTransform(smoothProx, [0, 1], [0, -6]);
  const zIndex = useTransform(smoothProx, (p) => Math.round(1 + p * 30));
  const glowOpacity = useTransform(smoothProx, [0, 1], [0, 0.85]);

  return (
    <motion.div
      ref={orbRef}
      className="relative aspect-square cursor-pointer"
      style={{ zIndex }}
    >
      <motion.div
        className="relative size-full will-change-transform"
        style={{ scale, y: liftY }}
      >
        {/* Soft outer luminous halo driven smoothly by proximity */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 -z-10 rounded-full blur-md"
          style={{
            opacity: glowOpacity,
            backgroundColor: anchors[0].color,
          }}
        />
        <motion.div
          className="relative grid size-full place-items-center overflow-hidden rounded-full bg-cover shadow-[0_6px_16px_rgba(0,0,0,0.35)] ring-1 ring-black/15"
          style={{
            backgroundColor: anchors[0].color,
            backgroundImage: url ? `url(${url})` : undefined,
          }}
          animate={wave ? { y: ['0%', '-42%', '0%'] } : { y: '0%' }}
          transition={
            wave
              ? {
                  duration: 0.65,
                  ease: ['easeOut', 'easeIn'],
                  delay: 0.08 * index,
                  repeat: Infinity,
                  repeatDelay: 1.84,
                }
              : { type: 'spring', stiffness: 260, damping: 24 }
          }
        >
          {/* Soft specular highlight sheen on hover */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              opacity: sheenOpacity,
              background:
                'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 64%)',
            }}
          />
          <motion.span
            className="relative z-10 grid place-items-center"
            style={{ scale: iconScale, rotate: iconRotate }}
          >
            <Icon className="size-3 text-[#0f0f0f] stroke-[2.25] sm:size-3.5 md:size-4" />
          </motion.span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

const AnimatedPriceCountdown: React.FC = () => {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 95%', 'center 52%'],
  });
  const [price, setPrice] = useState(100);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const eased = 1 - Math.pow(1 - clamped, 2.2);
    const next = 100 * (1 - eased);
    setPrice(next < 0.05 ? 0 : next);
  });

  return (
    <p ref={ref} className="font-heading-walt text-6xl tabular-nums leading-none md:text-7xl">
      ${price.toFixed(2)}
    </p>
  );
};

const GradientFeatureCard: React.FC<{
  cacheKey: string;
  anchors: MeshAnchor[];
  time: number;
  className?: string;
  children: React.ReactNode;
}> = ({ cacheKey, anchors, time, className = '', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '200px 0px' });
  const fallback = useWebGLSnapshot(cacheKey, anchors, time, 512, 768);

  return (
      <div
        ref={ref}
        data-surface="box"
        className={`surface-light relative isolate flex flex-col items-center gap-6 overflow-hidden rounded-[1.5rem] bg-[#b8cbfa] bg-cover bg-center px-6 py-10 text-[#0f0f0f] md:px-10 md:py-14 ${className}`}
        style={{ backgroundImage: fallback ? `url(${fallback})` : undefined }}
      >
      {inView && <WebGLMesh anchors={anchors} startTime={time} pull className="absolute inset-0 -z-10" />}
      <div className="relative z-10 flex w-full flex-col items-center gap-6">{children}</div>
    </div>
  );
};

export const ModelsAndGuarantee: React.FC<{
  onTrySamples: (o: { x: number; y: number }) => void;
  onAsk: (o: { x: number; y: number }) => void;
}> = ({ onTrySamples, onAsk }) => {
  const waveRef = useRef<HTMLDivElement>(null);
  const waveActive = useInView(waveRef, { margin: '100px 0px' });
  const orbMouseX = useMotionValue(Infinity);
  const [orbsHovered, setOrbsHovered] = useState(false);

  return (
    <section id="engines" aria-labelledby="models-heading" className="page-column relative scroll-mt-28">
      <div data-grid="top" className="pt-section text-center">
        <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[var(--brand)]">
          Pick your model
        </p>
        <motion.h2
          {...revealMotionProps(0)}
          id="models-heading"
          data-surface="text"
          data-cap="0.02"
          data-ball-start="0.15"
          className="heading-section mx-auto mt-3 max-w-4xl"
        >
          Free answers, three ways.
        </motion.h2>
      </div>

      {/* Two side-by-side interactive WebGL2 cards */}
      <div data-grid="top" className="mt-section pt-section">
        <motion.div {...revealMotionProps(1)} className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-2">
          <GradientFeatureCard cacheKey="card-webgpu" anchors={CORPUS_CHAT_LIGHT_ANCHORS} time={140.7}>
            <span className="rounded-full bg-[#0f0f0f] px-3.5 py-1 font-mono-code text-[11px] font-semibold text-[#fffe73]">
              RECOMMENDED · WEBGPU
            </span>
            <h3 className="text-center text-2xl font-medium md:text-3xl">Gemma 4 in your browser</h3>
            <AnimatedPriceCountdown />
            <p className="text-center text-sm font-medium text-[#0f0f0f]/75">
              100% private · weights cached in browser storage
            </p>
            <button
              type="button"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onTrySamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0f0f0f] px-7 text-sm font-semibold text-white transition-transform hover:scale-[1.03]"
            >
              <Sparkles className="size-4 text-[#fffe73]" />
              <span>Launch WebGPU Workspace</span>
            </button>
            <ul className="w-full divide-y divide-[#0f0f0f]/15 text-sm md:text-base">
              <li className="py-3 flex items-baseline justify-between gap-3">
                <span className="font-semibold">Gemma 4 E2B</span>
                <span className="font-mono-code text-xs text-right">2.8 GB · Best answers</span>
              </li>
              <li className="py-3 flex items-baseline justify-between gap-3">
                <span className="font-semibold">Qwen3 1.7B</span>
                <span className="font-mono-code text-xs text-right">1.0 GB · Balanced</span>
              </li>
              <li className="py-3 flex items-baseline justify-between gap-3">
                <span className="font-semibold">Gemma 3 1B</span>
                <span className="font-mono-code text-xs text-right">0.6 GB · Fastest download</span>
              </li>
              <li className="py-3 flex items-baseline justify-between gap-3">
                <span className="font-semibold">Instant Mode</span>
                <span className="font-mono-code text-xs text-right">0 MB · Extractive quotes</span>
              </li>
            </ul>
          </GradientFeatureCard>

          <div className="flex flex-col gap-6">
            <GradientFeatureCard
              cacheKey="card-byok"
              anchors={CORPUS_CARD_WARM_ANCHORS}
              time={60}
              className="flex-1 justify-center"
            >
              <span className="rounded-full bg-[#0f0f0f]/10 px-3.5 py-1 font-mono-code text-[11px] font-semibold">
                FREE TIER OR BYOK
              </span>
              <h3 className="text-center text-2xl font-bold md:text-3xl">
                Google AI Studio & Cloud APIs
              </h3>
              <p className="text-center text-base font-medium text-[#0f0f0f]/80 max-w-md">
                Use <code className="font-mono-code font-bold">gemma-4-26b-a4b-it</code> on Google AI
                Studio’s free tier, or connect Groq, OpenRouter, Claude, or any OpenAI-compatible
                endpoint directly from your tab.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onAsk({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-full bg-[#0f0f0f] px-6 text-sm font-semibold text-white transition-transform hover:scale-[1.03]"
              >
                <ShieldCheck className="size-4 text-[#fffe73]" />
                <span>Configure Model in Workspace</span>
              </button>
            </GradientFeatureCard>

            <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-6 py-8 text-center">
              <Lock className="size-6 text-[var(--brand)]" />
              <h4 className="text-lg font-bold text-[var(--foreground)]">Tab-Only Key Isolation</h4>
              <p className="body-sm max-w-md text-[var(--ink-2)]">
                API keys stay exclusively in session memory for the active browser tab and requests go
                straight from your browser to the provider.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 14-Orb Mexican Wave Privacy Guarantee (replicates ProductLab `l2` / `l0`) */}
      <motion.div
        {...revealMotionProps(1)}
        id="privacy"
        data-grid="top bottom"
        data-grid-span="start"
        className="mt-section py-section scroll-mt-28"
      >
        <div className="mx-auto flex max-w-4xl flex-col gap-6 text-center">
          <div
            ref={waveRef}
            aria-hidden="true"
            onPointerMove={(e) => {
              orbMouseX.set(e.clientX);
              if (!orbsHovered) setOrbsHovered(true);
            }}
            onMouseMove={(e) => {
              orbMouseX.set(e.clientX);
              if (!orbsHovered) setOrbsHovered(true);
            }}
            onPointerDown={(e) => {
              orbMouseX.set(e.clientX);
              if (!orbsHovered) setOrbsHovered(true);
            }}
            onPointerLeave={() => {
              orbMouseX.set(Infinity);
              setOrbsHovered(false);
            }}
            onMouseLeave={() => {
              orbMouseX.set(Infinity);
              setOrbsHovered(false);
            }}
            className="mx-auto mb-4 grid w-full max-w-3xl grid-cols-7 gap-3 py-5 sm:grid-cols-[repeat(14,minmax(0,1fr))] sm:gap-2 md:gap-3.5"
          >
            {Array.from({ length: 14 }, (_, i) => (
              <GuaranteeOrb
                key={i}
                index={i}
                wave={waveActive && !orbsHovered}
                mouseX={orbMouseX}
              />
            ))}
          </div>
          <h3 className="heading-card text-[var(--foreground)]">
            Your documents stay yours. Zero server uploads.
          </h3>
          <p className="body mx-auto max-w-2xl text-[var(--ink-2)]">
            Parsing, chunking, MiniLM vector indexing, hybrid retrieval, DuckDB SQL queries, and
            IndexedDB persistence run strictly inside your machine. Hover any orb above — or click the
            rolling Corpus orb to open the assistant.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {['On device · Zero upload', 'No accounts · No tracking', 'Your keys · Tab-only'].map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-[var(--line-2)] bg-[var(--card)] px-4 py-1.5 font-mono-code text-xs text-[var(--brand-2)]"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      <PhysicsOrbLayer id="pricing" count={1} fromAbovePage={false} still onAsk={onAsk} />
    </section>
  );
};

// 7. Mentor / Router Pinned Split Story (replicates ProductLab Section 8 `lI`)
export const MentorRouterSection: React.FC<{ onAsk: (o: { x: number; y: number }) => void }> = ({
  onAsk,
}) => (
  <ScrollChatStory
    id="router-story"
    question="How does Corpus decide between document citations and DuckDB SQL?"
    buttonLabel="Inspect Live Router"
    onAsk={onAsk}
    messages={[
      {
        text: 'Step 01 — Intent Planner classifies every prompt into Overview, Comparison, Lookup, or Data SQL before touching the index.',
        source: 'route.intent.ts',
      },
      {
        text: 'For Comparison questions ("v1 vs v2"), Corpus enforces per-document retrieval quotas so a verbose PDF never crowds out a concise spec.',
        source: 'retrieve.mmr.ts',
      },
      {
        text: 'For table questions ("failure rate by pipeline"), it sends the auto-profiled column schema to generate valid DuckDB SQL and runs it inside a Web Worker in under 50 ms.',
        source: 'duckdb.worker.ts',
      },
      {
        text: 'Every answer returns exact source chunk anchors and scores (0.7 vector + 0.3 keyword) so you can verify every claim.',
        source: 'pipeline.telemetry.ts',
      },
    ]}
    aside={
      <div className="flex size-full flex-col justify-between bg-[#0f0f0f] p-6">
        <div className="flex items-center justify-between">
          <span className="font-mono-code text-xs text-[var(--brand-yellow)]">LIVE ROUTER TELEMETRY</span>
          <span className="size-2.5 rounded-full bg-[var(--brand-red)] motion-safe-live-dot" />
        </div>
        <div className="my-auto flex flex-col gap-3">
          {[
            { stage: '01 Parse', stat: '4 files · 5,755 chars' },
            { stage: '02 Chunk', stat: '9 chunks · 900 / 150' },
            { stage: '03 Embed', stat: 'MiniLM 384d · WebGPU' },
            { stage: '04 Index', stat: 'BM25 + Cosine + MMR' },
            { stage: '05 Route', stat: 'Comparison / SQL / QA' },
            { stage: '06 Generate', stat: 'Cited + dbt YAML' },
          ].map((row) => (
            <div
              key={row.stage}
              className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2.5 font-mono-code text-xs"
            >
              <span className="text-[var(--foreground)] font-semibold">{row.stage}</span>
              <span className="text-[var(--brand-2)]">{row.stat}</span>
            </div>
          ))}
        </div>
        <p className="font-mono-code text-[11px] text-[var(--muted)]">
          Scroll right-hand chat to scrub router execution →
        </p>
      </div>
    }
  />
);

// 8. Sample Launch Parallax Section (replicates ProductLab Section 9 `r3` with scroll-linked y & scale)
export const SampleLaunchSection: React.FC<{
  onTrySamples: (o: { x: number; y: number }) => void;
  onUseOwnFiles: (o: { x: number; y: number }) => void;
  onAsk: (o: { x: number; y: number }) => void;
}> = ({ onTrySamples, onUseOwnFiles, onAsk }) => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const parallaxY = useTransform(scrollYProgress, [0, 1], ['5%', '-5%']);

  return (
    <section
      ref={ref}
      id="samples"
      aria-labelledby="samples-heading"
      className="page-column relative scroll-mt-28"
    >
      <div data-grid="top">
        <div data-grid="bottom" className="grid lg:grid-cols-2">
          {/* Left: Scroll-parallax animated telemetry/workflow preview */}
          <div className="px-3 py-6 sm:px-4 lg:px-0 lg:py-section lg:pr-8">
            <div className="w-full overflow-hidden rounded-2xl border border-[var(--line-2)] bg-[var(--card)]">
              <motion.div style={{ y: parallaxY, scale: 1.08 }} className="p-4 max-lg:!transform-none sm:p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3 font-mono-code text-xs">
                  <span className="truncate text-[var(--brand)]">corpus://samples-bundle</span>
                  <span className="text-[var(--muted)]">169 rows · 3 docs</span>
                </div>
                <pre className="mt-4 overflow-x-auto font-mono-code text-[11px] leading-relaxed text-[var(--ink-2)] sm:text-xs">
{`SELECT
  pipeline,
  round(100 * avg(status = 'failed'), 1) AS failure_pct,
  round(avg(duration_min), 1) AS avg_min
FROM pipeline_runs
GROUP BY 1
ORDER BY 2 DESC;`}
                </pre>
                <div className="mt-5 grid grid-cols-3 gap-1.5 font-mono-code text-[10px] sm:gap-2 sm:text-[11px]">
                  <div className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--well)] p-2 sm:p-2.5">
                    <div className="truncate text-[var(--muted)]">sap_orders</div>
                    <div className="mt-1 text-xs font-bold text-[var(--warn)] sm:text-sm">7.8% fail</div>
                  </div>
                  <div className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--well)] p-2 sm:p-2.5">
                    <div className="truncate text-[var(--muted)]">telemetry</div>
                    <div className="mt-1 text-xs font-bold text-[var(--brand)] sm:text-sm">3.4% fail</div>
                  </div>
                  <div className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--well)] p-2 sm:p-2.5">
                    <div className="truncate text-[var(--muted)]">events</div>
                    <div className="mt-1 text-xs font-bold text-[var(--ok)] sm:text-sm">0.9% fail</div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Right: Copy + 3 sample items + Quick Launch CTA */}
          <div data-grid="top left" className="flex flex-col justify-center gap-6 px-4 py-8 sm:px-6 lg:px-10 lg:py-section">
            <motion.h2
              {...revealMotionProps(0)}
              id="samples-heading"
              className="heading-section"
            >
              <span data-surface="text" data-cap="0.02" data-ball-start="0.5">
                See it answer from real files
              </span>
            </motion.h2>
            <p className="body text-[var(--ink-2)]">
              Launch instantly with 4 pre-loaded artifacts and test hybrid RAG, side-by-side doc
              comparison, and in-browser SQL profiling:
            </p>
            <ol className="flex flex-col gap-3 body-sm text-[var(--ink-2)]">
              {[
                'lakehouse-design-v1.md & v2.md — compare nightly batch vs 15-minute streaming SLA.',
                'incident-postmortem-2026-03.md — trace root cause & schema evolution quarantine.',
                'pipeline-runs.csv (169 × 8) — detect IQR outliers and export dbt schema.yml.',
              ].map((line, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-heading-walt text-lg text-[var(--brand-blue)]">{i + 1}.</span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>

            <div className="mt-2 flex flex-wrap gap-3">
              <button
                type="button"
                data-surface="box"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onTrySamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--brand)] px-6 text-sm font-semibold text-[var(--on-brand)] transition-transform hover:scale-[1.03]"
              >
                <span>Load Sample Workspace</span>
                <ArrowRight className="size-4" />
              </button>
              <button
                type="button"
                data-surface="box"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onUseOwnFiles({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--line-2)] px-6 text-sm font-semibold text-[var(--foreground)] transition-colors hover:bg-white/8"
              >
                <Upload className="size-4" />
                <span>Drop My Files</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <PhysicsOrbLayer id="free-trainings" count={1} fromAbovePage={false} still onAsk={onAsk} />
    </section>
  );
};

// 9. Ask More Strip (replicates ProductLab Section 10 `th`)
export const AskMoreSection: React.FC<{ onAsk: (o: { x: number; y: number }) => void }> = ({
  onAsk,
}) => (
  <section aria-labelledby="ask-more-heading" className="page-column relative">
    <div data-grid="top">
      <div
        data-grid="bottom"
        data-grid-span="start"
        className="flex flex-col gap-6 py-8 md:flex-row md:items-stretch md:gap-0 md:py-0"
      >
        <motion.h2
          {...revealMotionProps(0)}
          id="ask-more-heading"
          className="flex-1 heading-section px-4 pt-6 pb-2 md:px-0 md:py-20"
        >
          <span data-surface="text" data-cap="0.02" data-ball-start="0.3">
            Did we miss anything?
          </span>
        </motion.h2>
        <motion.div
          {...revealMotionProps(1)}
          data-grid="left"
          className="flex items-center px-4 pb-4 md:w-[28%] md:justify-center md:px-0 md:pb-0"
        >
          <button
            type="button"
            data-surface="box"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onAsk({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
            className="inline-flex h-14 items-center gap-2.5 rounded-full bg-white px-6 text-base font-semibold text-[#0f0f0f] shadow-lg transition-transform hover:scale-[1.03]"
          >
            <MessageSquare className="size-5" />
            <span>Ask Corpus AI</span>
          </button>
        </motion.div>
      </div>
    </div>
    <PhysicsOrbLayer id="ask-more" count={1} fromAbovePage={false} still onAsk={onAsk} />
  </section>
);

// 10. Open Source & Architecture Showcase (replicates ProductLab Section 11 `sa`)
export const BuiltWithPrivacySection: React.FC<{
  onTrySamples: (o: { x: number; y: number }) => void;
}> = ({ onTrySamples }) => (
  <section aria-labelledby="publisher-heading" className="page-column grid gap-6 lg:grid-cols-[1fr_1fr_1.35fr]">
    <div data-grid="top bottom left right" className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 flex flex-col justify-between min-h-[300px]">
      <div className="flex items-center justify-between font-mono-code text-xs text-[var(--brand)]">
        <span>VECTOR ENGINE</span>
        <Layers className="size-4" />
      </div>
      <div className="my-6 flex flex-col gap-2">
        <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
          <div className="h-full w-[100%] bg-[var(--brand)]" />
        </div>
        <div className="flex justify-between font-mono-code text-[11px] text-[var(--muted)]">
          <span>Hybrid BM25+Cosine</span>
          <span className="text-[var(--foreground)]">100% hit@1</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden mt-2">
          <div className="h-full w-[82%] bg-[var(--accent)]" />
        </div>
        <div className="flex justify-between font-mono-code text-[11px] text-[var(--muted)]">
          <span>Vector-only MRR</span>
          <span className="text-[var(--foreground)]">0.82</span>
        </div>
      </div>
      <p className="text-sm font-semibold text-[var(--foreground)]">On-device MiniLM 384d + MMR</p>
    </div>

    <div data-grid="top bottom left right" className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 flex flex-col justify-between min-h-[300px]">
      <div className="flex items-center justify-between font-mono-code text-xs text-[var(--accent)]">
        <span>DATA CONTRACTS</span>
        <FolderGit2 className="size-4" />
      </div>
      <pre className="my-4 rounded-xl bg-[#0f0f0f] p-3 font-mono-code text-[11px] text-[var(--brand-yellow)] overflow-x-auto">
{`models:
  - name: pipeline_runs
    columns:
      - name: run_id
        tests: [not_null, unique]`}
      </pre>
      <p className="text-sm font-semibold text-[var(--foreground)]">Auto-generated dbt schema.yml</p>
    </div>

    <div data-grid="top" className="flex flex-col justify-between gap-6 px-4 py-8 sm:px-6 lg:px-0 lg:py-section lg:pl-10">
      <div>
        <motion.h2 {...revealMotionProps(0)} id="publisher-heading" className="heading-section">
          Open source &amp; local-first
        </motion.h2>
        <p className="mt-5 body text-[var(--ink-2)]">
          Built by Aditya Malviya under the MIT License. Inspect the pipeline, evaluate retrieval
          scores live, and run Gemma 4 + DuckDB-WASM right in your browser.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a
          href="https://github.com/adityamalviya04692/Project-Corpus"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#0f0f0f] transition-transform hover:scale-[1.03]"
        >
          <Github className="size-4" />
          <span>View source on GitHub</span>
          <ExternalLink className="size-3.5" />
        </a>
        <button
          type="button"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onTrySamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--line-2)] px-6 text-sm font-semibold text-[var(--foreground)] hover:bg-white/8"
        >
          <span>Open Workspace</span>
        </button>
      </div>
    </div>
  </section>
);

// 11. Footer with Giant Display Wordmark + Resting Corpus Orb (replicates ProductLab `sM`)
export const FooterSection: React.FC<{ onAsk: (o: { x: number; y: number }) => void }> = ({
  onAsk,
}) => (
  <footer className="page-column relative">
    <div
      data-grid="top"
      className="flex flex-col gap-8 pt-8 pb-6 body-sm text-[var(--ink-2)] md:flex-row md:flex-wrap md:items-start md:gap-x-8 md:pt-12 md:pb-8"
    >
      <div className="md:w-[18%]">
        <a href="#top" aria-label="Back to top">
          <CorpusGlitchLogo />
        </a>
      </div>

      <ul className="flex flex-col gap-2 md:w-[16%]">
        {[
          { label: 'How it works', href: '#how' },
          { label: 'Models', href: '#engines' },
          { label: 'Privacy', href: '#privacy' },
          { label: 'Samples', href: '#samples' },
        ].map((link) => (
          <li key={link.label}>
            <a href={link.href} className="inline-block py-1 hover:text-[var(--foreground)] hover:underline underline-offset-4">
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      <div className="flex max-w-md flex-col gap-4">
        <p>
          Corpus is an open-source browser-native RAG and DuckDB-WASM analytics workspace built for
          engineers, analysts, and privacy-conscious teams.
        </p>
        <div className="flex flex-wrap gap-4 font-mono-code text-xs">
          <a
            href="https://github.com/adityamalviya04692/Project-Corpus"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--brand)] hover:underline underline-offset-4"
          >
            github.com/adityamalviya04692/Project-Corpus ↗
          </a>
          <a
            href="https://adityamalviya04692.github.io/Portfolio/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] hover:underline underline-offset-4"
          >
            Built by Aditya Malviya ↗
          </a>
        </div>
      </div>

      <div className="md:ml-auto flex flex-col gap-2 font-mono-code text-xs text-[var(--muted)]">
        <p>Corpus · MIT Licensed</p>
        <p>Zero servers · 100% local</p>
      </div>
    </div>

    {/* Giant full-width footer wordmark + resting Corpus Orb */}
    <div className="mt-8 pb-4 text-center md:pb-6">
      <div className="relative select-none pt-10 pb-2 md:pt-20">
        <span data-grid="top" className="block" />
        <div
          data-surface="text"
          data-cap="0.02"
          data-ball-start="0.5"
          className="font-heading-stan text-[clamp(3.6rem,15.5vw,13.5rem)] leading-[0.88] tracking-[-0.02em] text-[var(--foreground)]"
        >
          CORPUS
        </div>
        <div className="mt-3 flex justify-center px-4 font-heading-walt text-[clamp(1.15rem,2.4vw,2rem)] leading-[1.35] tracking-tight text-[var(--ink-2)]">
          <CalligraphicWordmark text="Search your documents, query your tables." />
        </div>
      </div>
    </div>

    <PhysicsOrbLayer id="footer" count={1} fromAbovePage={false} still onAsk={onAsk} />
  </footer>
);
