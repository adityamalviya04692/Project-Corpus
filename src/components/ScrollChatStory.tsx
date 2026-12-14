import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, MessageSquare, User } from 'lucide-react';
import { BotAvatar } from './BotAvatar';
import { SectionEdgeRule } from './EditorialGrid';
import { CORPUS_CHAT_LIGHT_ANCHORS, GrainOverlay, WebGLMesh } from './WebGLMesh';

export interface ScrollStoryMessage {
  text: string;
  source?: string;
  role?: 'user' | 'assistant';
}

const noopSubscribe = () => () => {};

// Animated mouse-wheel SVG (exact ProductLab `lV` idle scroll cue)
const ScrollMouseCue: React.FC = () => (
  <svg viewBox="0 0 24 24" className="size-5 max-sm:hidden" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.74 17.09C4.93 19.48 6.82 21.51 9.27 21.81C10.16 21.92 11.08 22 12 22C12.92 22 13.84 21.92 14.73 21.81C17.18 21.51 19.07 19.48 19.26 17.09C19.39 15.43 19.5 13.73 19.5 12C19.5 10.27 19.39 8.57 19.26 6.91C19.07 4.52 17.18 2.49 14.73 2.19C13.84 2.08 12.92 2 12 2C11.08 2 10.16 2.08 9.27 2.19C6.82 2.49 4.93 4.52 4.74 6.91C4.61 8.57 4.5 10.27 4.5 12C4.5 13.73 4.61 15.43 4.74 17.09Z" />
    <motion.g animate={{ y: [0, 2, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}>
      <path d="M12 6.84V11.76" />
      <path d="M10 7.86C10.99 6.84 11.58 5.94 12.04 6C12.42 6 12.78 6.6 14 7.86" />
      <path d="M14 11.14C13.01 12.16 12.42 13.06 11.96 13C11.58 13 11.22 12.4 10 11.14" />
    </motion.g>
  </svg>
);

export const ScrollChatStory: React.FC<{
  id: string;
  question: string;
  messages: ScrollStoryMessage[];
  buttonLabel?: string;
  onAsk: (origin: { x: number; y: number }) => void;
  aside?: React.ReactNode;
}> = ({ id, question, messages, buttonLabel = 'Open Corpus Chat', onAsk, aside }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stickyTopRef = useRef(0);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const wordLists = messages.map((m) =>
    (m.source ? `${m.text}\n— ${m.source}` : m.text).split(' ')
  );
  const QUESTION_TYPE_STEPS = 20;
  const QUESTION_PAUSE_STEPS = 4;
  const QUESTION_TOTAL_STEPS = QUESTION_TYPE_STEPS + QUESTION_PAUSE_STEPS;
  const totalSteps = QUESTION_TOTAL_STEPS + wordLists.reduce((acc, w) => acc + w.length + 10, 0);

  // Vertically center the sticky card with ResizeObserver (exact ProductLab `lR` layout)
  useLayoutEffect(() => {
    const el = stickyRef.current;
    if (!el) return;
    const landscapeShort = window.matchMedia('(orientation: landscape) and (max-height: 30rem)');
    const recalc = () => {
      if (landscapeShort.matches) {
        el.style.top = '';
        stickyTopRef.current = parseFloat(getComputedStyle(el).top) || 80;
        return;
      }
      stickyTopRef.current = Math.max(0, (window.innerHeight - el.offsetHeight) / 2);
      el.style.top = `${stickyTopRef.current}px`;
    };
    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    window.addEventListener('resize', recalc);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, []);

  const [inRange, setInRange] = useState(false);
  useEffect(() => {
    if (!trackRef.current) return;
    const io = new IntersectionObserver(([entry]) => setInRange(!!entry?.isIntersecting), {
      rootMargin: '200px 0px',
    });
    io.observe(trackRef.current);
    return () => io.disconnect();
  }, []);

  const subscribeScrollResize = useCallback(
    (cb: () => void) => {
      if (!inRange) return noopSubscribe();
      window.addEventListener('scroll', cb, { passive: true });
      window.addEventListener('resize', cb);
      return () => {
        window.removeEventListener('scroll', cb);
        window.removeEventListener('resize', cb);
      };
    },
    [inRange]
  );

  const stepIndex = useSyncExternalStore(
    subscribeScrollResize,
    () => {
      if (!trackRef.current || !stickyRef.current) return 0;
      const rect = trackRef.current.getBoundingClientRect();
      const travel = Math.max(1, rect.height - stickyRef.current.offsetHeight);
      const progress = Math.min(1, Math.max(0, (stickyTopRef.current - rect.top) / travel));
      return Math.round(progress * totalSteps);
    },
    () => 0
  );

  // Pre-pin typing progress so the question starts typing as the user reaches the section
  // and finishes typing right before the first answer bubble opens
  const questionTypePct = useSyncExternalStore(
    subscribeScrollResize,
    () => {
      if (!trackRef.current) return 0;
      const rect = trackRef.current.getBoundingClientRect();
      const preRollPx = 160;
      if (rect.top > stickyTopRef.current + preRollPx) return 0;
      if (stepIndex >= QUESTION_TYPE_STEPS) return 1;
      const entryPct = Math.min(1, Math.max(0, (stickyTopRef.current + preRollPx - rect.top) / preRollPx));
      const pinPct = Math.min(1, Math.max(0, stepIndex / QUESTION_TYPE_STEPS));
      // Blend entry approach (0 -> 0.28) with pinned scroll (0.28 -> 1.0)
      return Math.min(1, entryPct * 0.28 + pinPct * 0.72);
    },
    () => 0
  );

  const isPinned = useSyncExternalStore(
    subscribeScrollResize,
    () => {
      if (!trackRef.current || !stickyRef.current) return false;
      const rect = trackRef.current.getBoundingClientRect();
      return rect.top <= stickyTopRef.current + 1 && rect.bottom >= stickyTopRef.current + stickyRef.current.offsetHeight + 1;
    },
    () => false
  );

  // Idle scroll detector: shows "Scroll down to continue" cue after 1500ms pause while pinned
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), 1500);
    const onScroll = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), 1500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const showHint = isPinned && idle && stepIndex < totalSteps;

  const typedQuestion = question.slice(0, Math.round(questionTypePct * question.length));
  const isTypingQuestion = questionTypePct < 1;

  // Decode word-by-word phase (starts right after the question finishes typing + brief send beat)
  const state = (() => {
    let cursor = stepIndex - QUESTION_TOTAL_STEPS;
    if (cursor < 0) return { quote: 0, words: 0, phase: 'wait' as const };
    const lastIdx = wordLists.length - 1;
    for (let i = 0; i <= lastIdx; i++) {
      const len = wordLists[i].length;
      if (cursor < len) return { quote: i, words: cursor + 1, phase: 'stream' as const };
      cursor -= len;
      if (cursor < 10 || i === lastIdx) return { quote: i, words: len, phase: 'read' as const };
      cursor -= 10;
    }
    return { quote: lastIdx, words: wordLists[lastIdx].length, phase: 'read' as const };
  })();

  const visibleMessages = wordLists
    .slice(0, state.phase === 'stream' || state.phase === 'read' ? state.quote + 1 : state.quote)
    .map((words, idx) => ({
      id: `story-${idx}`,
      role: messages[idx]?.role ?? 'assistant',
      text: (idx === state.quote && state.phase === 'stream' ? words.slice(0, state.words) : words).join(' '),
    }));

  // Keep internal log pinned to newest streamed message
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [stepIndex]);

  const skipSection = () => {
    let el: HTMLElement | null = sectionRef.current;
    while (el && !el.nextElementSibling) el = el.parentElement;
    const next = el?.nextElementSibling as HTMLElement | null;
    if (!next) return;
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    window.scrollTo({ top: window.scrollY + next.getBoundingClientRect().top - headerBottom, behavior: 'smooth' });
  };

  return (
    <section ref={sectionRef} aria-labelledby={id} className="page-column">
      <div ref={trackRef} className="relative">
        {aside && (
          <div
            aria-hidden="true"
            data-grid="left right"
            className="absolute inset-y-0 left-[34%] w-6 max-md:hidden"
          />
        )}

        <div
          ref={stickyRef}
          className="sticky top-24 flex h-[min(36rem,calc(100dvh-10rem))] flex-col gap-4 md:h-[min(38rem,calc(100dvh-12rem))] md:flex-row md:gap-6"
        >
          <SectionEdgeRule edge="top" splitGap={!!aside} />
          <SectionEdgeRule edge="bottom" splitGap={!!aside} />

          {/* Mobile skip button */}
          <button
            type="button"
            onClick={skipSection}
            className="absolute top-full left-1/2 mt-3 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-1.5 text-xs font-medium text-[var(--ink-2)] md:hidden"
          >
            <span>Skip</span>
            <ArrowDown className="size-3.5" />
          </button>

          {aside && (
            <div className="relative shrink-0 overflow-hidden rounded-[1rem] border border-[var(--line)] bg-[var(--card)] max-md:hidden md:w-[34%]">
              {aside}
            </div>
          )}

          {/* Light grainy WebGL2 Card (`surface-light`) */}
          <div className="surface-light relative isolate min-h-0 flex-1 overflow-hidden rounded-[1rem] text-[var(--foreground)] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
            {inRange && <WebGLMesh anchors={CORPUS_CHAT_LIGHT_ANCHORS} pull className="absolute inset-0 -z-10" />}
            <GrainOverlay />

            {/* Accessible static copy */}
            <div className="sr-only">
              <h2 id={id}>{question}</h2>
              <ul>
                {messages.map((m, i) => (
                  <li key={i}>{m.text}</li>
                ))}
              </ul>
            </div>

            {/* Scroll-driven Chat Log with CSS scroll-timeline top mask */}
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-16 flex flex-col md:bottom-[15%]">
              <div className="chat-fade-top relative flex size-full min-h-0 flex-col overflow-hidden">
                <div
                  ref={scrollerRef}
                  className="chat-scroll-timeline scrollbar-none size-full overflow-y-auto px-4 pt-8 pb-8 md:px-10"
                >
                  <div className="mx-auto flex max-w-2xl flex-col gap-4 relative">
                    {/* Initial User Question Bubble (right-aligned with User icon, typed live on scroll) */}
                    <div className="flex items-end justify-end gap-3 self-end max-w-[90%]">
                      <div className="min-h-[2.75rem] rounded-[1.5rem] rounded-br-md bg-[#0f0f0f] px-5 py-3.5 text-sm font-medium text-white shadow-sm md:text-base">
                        <span>{typedQuestion}</span>
                        {isTypingQuestion && (
                          <span
                            aria-hidden="true"
                            className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.15em] animate-[blink-caret_0.75s_infinite] bg-[var(--brand-yellow)]"
                          />
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-[#0f0f0f]/15 bg-[#0f0f0f] text-white shadow-sm md:size-10"
                      >
                        <User className="size-4 md:size-5" />
                      </span>
                    </div>

                    {/* Streamed Conversation Bubbles: User on right with User icon, Corpus on left with Corpus logo */}
                    {visibleMessages.map((msg) =>
                      msg.role === 'user' ? (
                        <div key={msg.id} className="la-in flex items-end justify-end gap-3 self-end max-w-[90%]">
                          <div className="rounded-[1.5rem] rounded-br-md bg-[#0f0f0f] px-5 py-3.5 text-sm font-medium text-white shadow-sm md:text-base">
                            {msg.text}
                          </div>
                          <span
                            aria-hidden="true"
                            className="grid size-9 shrink-0 place-items-center rounded-full border border-[#0f0f0f]/15 bg-[#0f0f0f] text-white shadow-sm md:size-10"
                          >
                            <User className="size-4 md:size-5" />
                          </span>
                        </div>
                      ) : (
                        <div key={msg.id} className="la-in flex items-end gap-3 self-start max-w-[92%]">
                          <div className="size-9 shrink-0 md:size-10">
                            <BotAvatar
                              size={40}
                              label="Corpus Assistant"
                              className="size-full pointer-events-none"
                            />
                          </div>
                          <div className="rounded-[1.75rem] rounded-bl-md bg-white px-5 py-4 text-sm leading-relaxed text-[#0f0f0f] shadow-md md:text-base">
                            {msg.text.split('\n— ').map((part, pIdx) =>
                              pIdx === 0 ? (
                                <span key={pIdx}>{part}</span>
                              ) : (
                                <span key={pIdx} className="mt-2 block font-mono-code text-xs font-semibold text-[#0f0f0f]/60">
                                  — {part}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Idle Scroll Hint */}
            <AnimatePresence>
              {showHint && (
                <motion.p
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.4 }}
                  className="absolute bottom-4 left-5 hidden h-10 items-center gap-2 text-sm font-medium text-[#0f0f0f]/80 sm:flex md:bottom-6 md:left-7"
                >
                  <ScrollMouseCue />
                  <span>Keep scrolling to stream</span>
                </motion.p>
              )}
            </AnimatePresence>

            {/* Bottom-right Open Chat CTA */}
            <button
              type="button"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onAsk({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
              }}
              className="absolute right-4 bottom-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#0f0f0f] px-4 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03] md:right-6 md:bottom-6 md:h-11 md:px-5"
            >
              <MessageSquare className="size-4" />
              <span>{buttonLabel}</span>
            </button>
          </div>
        </div>

        {/* Scroll Track Height (matches ProductLab `12 * x`) */}
        <div aria-hidden="true" style={{ height: 12 * totalSteps }} />
      </div>
    </section>
  );
};
