import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie, MessageSquare, Sparkles } from 'lucide-react';
import { EDITORIAL_EASE } from './EditorialGrid';

const STORAGE_KEY = 'corpus-local-notice-ok';

export const BottomDockAndNotice: React.FC<{
  mode: 'read' | 'workspace';
  onAsk: (origin: { x: number; y: number }) => void;
}> = ({ mode, onAsk }) => {
  const [noticeVisible, setNoticeVisible] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [nearBottom, setNearBottom] = useState(false);

  // Mouse-at-bottom-edge proximity listener (surface quick chat dock when pointer reaches bottom 76px)
  useEffect(() => {
    if (mode !== 'read') {
      setNearBottom(false);
      return;
    }
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const threshold = window.innerHeight - 76;
      setNearBottom(e.clientY >= threshold);
    };
    const onLeave = () => setNearBottom(false);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [mode]);

  const dismissNotice = () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {}
    setNoticeVisible(false);
  };

  return (
    <>
      {/* Bottom-of-Viewport Mouse-Proximity Quick Chat Dock */}
      <AnimatePresence>
        {mode === 'read' && nearBottom && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2"
          >
            <div className="glass flex items-center gap-2 rounded-full px-3 py-2 shadow-2xl">
              <span className="hidden pl-2 font-mono-code text-xs text-[var(--brand-2)] sm:inline">
                Corpus Assistant ready
              </span>
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onAsk({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--brand-yellow)] px-4 text-xs font-semibold text-[#0f0f0f] transition-transform hover:scale-[1.03]"
              >
                <MessageSquare className="size-3.5" />
                <span>Ask your documents</span>
                <Sparkles className="size-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Right Local Storage / Privacy Notice Banner (replicates ProductLab `v` cookie toast) */}
      <AnimatePresence>
        {mode === 'read' && noticeVisible && (
          <motion.aside
            aria-label="Local privacy notice"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 1, duration: 0.5, ease: EDITORIAL_EASE } }}
            exit={{ opacity: 0, y: 16, transition: { duration: 0.25 } }}
            className="glass fixed right-4 bottom-4 left-4 z-40 flex max-w-md items-center gap-3.5 rounded-[2rem] py-2.5 pr-3 pl-5 text-xs text-[var(--ink-2)] sm:left-auto md:right-6 md:bottom-6"
          >
            <Cookie className="size-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
            <p className="flex-1 leading-snug">
              Files stay locally in IndexedDB on your device.{' '}
              <a href="#privacy" className="underline underline-offset-4 hover:text-[var(--brand)]">
                Privacy guarantee
              </a>
            </p>
            <button
              type="button"
              onClick={dismissNotice}
              className="shrink-0 rounded-full bg-[var(--brand-yellow)] px-3.5 py-1.5 text-xs font-semibold text-[#0f0f0f] hover:bg-[var(--brand-yellow)]/85"
            >
              OK
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
