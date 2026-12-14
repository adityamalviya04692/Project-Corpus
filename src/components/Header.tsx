import React, { useEffect, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Github, MessageSquare, Play, Sparkles, X } from 'lucide-react';
import { CorpusGlitchLogo } from './CorpusMark';

export type AppMode = 'read' | 'workspace';

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.8,
};

const EASE_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';

function subscribeScroll(cb: () => void) {
  window.addEventListener('scroll', cb, { passive: true });
  return () => window.removeEventListener('scroll', cb);
}

export const Header: React.FC<{
  mode: AppMode;
  onModeChange: (mode: AppMode, origin?: { x: number; y: number }, scrollTargetId?: string) => void;
  onLoadSamples: (origin?: { x: number; y: number }) => void;
  onOpenWalkthrough?: () => void;
}> = ({ mode, onModeChange, onLoadSamples, onOpenWalkthrough }) => {
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 24,
    () => false
  );
  const isRead = mode === 'read';
  const compact = isRead && scrolled;

  useEffect(() => {
    if (isRead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      const target = e.target;
      if ((target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) && target.value !== '') {
        return;
      }
      onModeChange('read');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRead, onModeChange]);

  return (
    <header
      className={`page-column grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 ${
        compact ? 'pt-3 md:pt-4' : 'pt-5 md:pt-8'
      } ${isRead ? 'pointer-events-none sticky top-0 z-30 *:pointer-events-auto' : 'border-b border-[var(--line)] pb-4'}`}
      style={{
        transition: `padding 600ms ${EASE_CSS}`,
      }}
    >
      {/* Left: Brand logo (glides smoothly inward toward the expanding center pill on scroll) */}
      {isRead ? (
        <a
          href="#top"
          aria-label="Corpus home — scroll to top"
          aria-hidden={compact}
          tabIndex={compact ? -1 : 0}
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`justify-self-start will-change-transform ${
            compact ? 'pointer-events-none' : ''
          }`}
          style={{
            opacity: compact ? 0 : 1,
            transform: compact ? 'translate3d(48px, 0, 0) scale(0.86)' : 'translate3d(0, 0, 0) scale(1)',
            filter: compact ? 'blur(6px)' : 'blur(0px)',
            transition: `transform 560ms ${EASE_CSS}, opacity 380ms ${EASE_CSS}, filter 440ms ${EASE_CSS}`,
          }}
        >
          <CorpusGlitchLogo />
        </a>
      ) : (
        <button
          type="button"
          aria-label="Back to overview"
          title="Return to Read view (Esc)"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onModeChange('read', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className="inline-flex size-11 items-center justify-center justify-self-start rounded-full bg-white/8 text-[var(--foreground)] transition-colors hover:bg-white/16 md:size-12"
        >
          <X className="size-5" />
        </button>
      )}

      {/* Center: Mode switcher pill — smoothly expands from small pill to full pill via 0fr -> 1fr grid slots */}
      <div
        className={`relative isolate flex items-center overflow-hidden rounded-[2rem] p-1.5 ${
          isRead
            ? compact
              ? 'glass shadow-[0_18px_48px_rgba(0,0,0,0.62)] ring-1 ring-white/14'
              : 'glass'
            : 'bg-white/8 border border-white/10'
        }`}
        style={{
          transition: `box-shadow 600ms ${EASE_CSS}, border-color 600ms ${EASE_CSS}, background-color 600ms ${EASE_CSS}`,
        }}
      >
        {/* Left docked slot: Corpus icon smoothly grows 0fr -> 1fr */}
        <div
          aria-hidden={!compact}
          className="grid items-center"
          style={{
            gridTemplateColumns: compact ? '1fr' : '0fr',
            opacity: compact ? 1 : 0,
            marginRight: compact ? '6px' : '0px',
            transition: `grid-template-columns 600ms ${EASE_CSS}, opacity 440ms ${EASE_CSS} ${compact ? '80ms' : '0ms'}, margin-right 600ms ${EASE_CSS}`,
          }}
        >
          <div className="min-w-0 overflow-hidden">
            <a
              href="#top"
              aria-label="Scroll to top"
              title="Back to top"
              tabIndex={compact ? 0 : -1}
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex h-10 items-center justify-center pl-2 pr-1 ${
                compact ? '' : 'pointer-events-none'
              }`}
              style={{
                transform: compact ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(-14px, 0, 0) scale(0.75)',
                transition: `transform 560ms ${EASE_CSS}`,
              }}
            >
              <CorpusGlitchLogo showLabel={false} />
            </a>
          </div>
        </div>

        {/* Center always-visible Read / Workspace switcher */}
        <div role="group" aria-label="View mode" className="relative flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-pressed={isRead}
            onClick={(e) => {
              if (!isRead) {
                const r = e.currentTarget.getBoundingClientRect();
                onModeChange('read', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }
            }}
            className={`relative inline-flex h-10 items-center gap-2 rounded-3xl px-4 text-sm font-medium transition-colors duration-300 md:px-5 ${
              isRead
                ? 'text-[var(--foreground)]'
                : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--foreground)]'
            }`}
          >
            {isRead && (
              <motion.span
                layoutId="header-active-mode"
                transition={PILL_SPRING}
                className="absolute inset-0 -z-10 rounded-3xl bg-white/12"
              />
            )}
            <BookOpen className="size-4 md:hidden" />
            <span className="max-md:sr-only">Read</span>
          </button>
          <button
            type="button"
            aria-pressed={!isRead}
            onClick={(e) => {
              if (isRead) {
                const r = e.currentTarget.getBoundingClientRect();
                onModeChange('workspace', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }
            }}
            className={`relative inline-flex h-10 items-center gap-2 rounded-3xl px-4 text-sm font-medium transition-colors duration-300 md:px-5 ${
              !isRead
                ? 'text-white font-semibold'
                : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--foreground)]'
            }`}
          >
            {!isRead && (
              <motion.span
                layoutId="header-active-mode"
                transition={PILL_SPRING}
                className="absolute inset-0 -z-10 rounded-3xl bg-[#0f0f0f]"
              />
            )}
            <MessageSquare className="size-4 md:hidden" />
            <span className="max-md:sr-only">Workspace</span>
          </button>
        </div>

        {/* Right docked slot: GitHub + Try samples smoothly grow 0fr -> 1fr */}
        <div
          aria-hidden={!compact}
          className="grid items-center"
          style={{
            gridTemplateColumns: compact ? '1fr' : '0fr',
            opacity: compact ? 1 : 0,
            marginLeft: compact ? '8px' : '0px',
            transition: `grid-template-columns 600ms ${EASE_CSS}, opacity 440ms ${EASE_CSS} ${compact ? '80ms' : '0ms'}, margin-left 600ms ${EASE_CSS}`,
          }}
        >
          <div className="min-w-0 overflow-hidden">
            <div
              className={`flex items-center gap-1.5 ${compact ? '' : 'pointer-events-none'}`}
              style={{
                transform: compact ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(18px, 0, 0) scale(0.9)',
                transition: `transform 560ms ${EASE_CSS}`,
              }}
            >
              <a
                href="https://github.com/adityamalviya04692/Project-Corpus"
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={compact ? 0 : -1}
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-[var(--foreground)] whitespace-nowrap transition-colors hover:bg-white/10"
              >
                <Github className="size-4 md:hidden" />
                <span className="max-md:sr-only">GitHub</span>
              </a>
              <button
                type="button"
                tabIndex={compact ? 0 : -1}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onLoadSamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--brand-yellow)] px-3 text-sm font-semibold text-[#0f0f0f] whitespace-nowrap transition-colors hover:bg-[var(--brand-yellow)]/85 sm:px-4"
              >
                <Sparkles className="size-4" />
                <span className="max-sm:sr-only">Try samples</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: GitHub + Try samples (glides smoothly inward toward the expanding center pill on scroll) */}
      <div
        aria-hidden={compact}
        className={`flex items-center gap-2 justify-self-end will-change-transform ${
          compact ? 'pointer-events-none' : ''
        }`}
        style={{
          opacity: compact ? 0 : 1,
          transform: compact ? 'translate3d(-48px, 0, 0) scale(0.86)' : 'translate3d(0, 0, 0) scale(1)',
          filter: compact ? 'blur(6px)' : 'blur(0px)',
          transition: `transform 560ms ${EASE_CSS}, opacity 380ms ${EASE_CSS}, filter 440ms ${EASE_CSS}`,
        }}
      >
        {isRead && onOpenWalkthrough && (
          <button
            type="button"
            tabIndex={compact ? -1 : 0}
            onClick={onOpenWalkthrough}
            aria-haspopup="dialog"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--line-2)] bg-white/[0.04] px-4 text-sm font-medium text-[var(--ink-2)] transition-colors hover:border-white/35 hover:bg-white/10 hover:text-[var(--foreground)] max-md:px-3"
          >
            <Play className="size-3.5 fill-current text-[var(--brand-yellow)]" />
            <span className="max-lg:sr-only">Walkthrough</span>
          </button>
        )}
        <a
          href="https://github.com/adityamalviya04692/Project-Corpus"
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={compact ? -1 : 0}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--ink-2)] transition-colors hover:bg-white/8 hover:text-[var(--foreground)] max-md:px-3 max-sm:hidden"
        >
          <Github className="size-4" />
          <span className="max-md:sr-only">GitHub</span>
        </a>
        <button
          type="button"
          tabIndex={compact ? -1 : 0}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onLoadSamples({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--brand-yellow)] px-5 text-sm font-semibold text-[#0f0f0f] transition-all hover:bg-[var(--brand-yellow)]/85 hover:-translate-y-0.5 max-md:px-3.5"
        >
          <Sparkles className="size-4" />
          <span className="max-sm:sr-only">Try samples</span>
        </button>
      </div>
    </header>
  );
};
