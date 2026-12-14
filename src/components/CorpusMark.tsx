import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';

// Replicates ProductLab's `sm` logo horizontal-band glitch animation (triggers every 5-12s)
export const CorpusGlitchLogo: React.FC<{ className?: string; showLabel?: boolean }> = ({
  className = '',
  showLabel = true,
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const clipId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [slices, setSlices] = useState<Array<{ y: number; height: number; dx: number }> | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let timer: ReturnType<typeof setTimeout>;
    const scheduleNext = () => {
      const delay = 5000 + Math.random() * 7000;
      timer = setTimeout(() => {
        if (document.visibilityState === 'visible') {
          let frame = 0;
          const totalFrames = 5;
          const runFrame = () => {
            if (frame >= totalFrames) {
              setSlices(null);
              scheduleNext();
              return;
            }
            const bands = [
              { y: 0, height: 10, dx: (Math.random() - 0.5) * 3.5 },
              { y: 10, height: 11, dx: (Math.random() - 0.5) * 5.2 },
              { y: 21, height: 11, dx: (Math.random() - 0.5) * 3.0 },
            ];
            setSlices(bands);
            frame++;
            timer = setTimeout(runFrame, 45 + Math.random() * 45);
          };
          runFrame();
        } else {
          scheduleNext();
        }
      }, delay);
    };
    scheduleNext();
    return () => {
      clearTimeout(timer);
      setSlices(null);
    };
  }, []);

  const art = (
    <g className="corpus-logo-group">
      <path
        d="M23 22.2a9.2 9.2 0 1 1 0-12.4"
        pathLength={100}
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.6"
        strokeLinecap="round"
        className="corpus-logo-c"
      />
      <circle cx="16" cy="16" r="2.6" fill="#b9a8ff" className="corpus-logo-dot-center" />
      <circle cx="25.8" cy="16" r="1.7" fill="#ffffff" className="corpus-logo-dot-right" />
    </g>
  );

  return (
    <span className={`corpus-mark-pill group inline-flex items-center gap-2.5 leading-none ${className}`}>
      <svg
        ref={ref}
        viewBox="0 0 32 32"
        aria-hidden="true"
        overflow="visible"
        className="corpus-mark-svg block size-7 shrink-0 transition-[filter,transform] duration-300 md:size-8"
      >
        {slices ? (
          <>
            <defs>
              {slices.map((s, idx) => (
                <clipPath key={idx} id={`${clipId}-band-${idx}`}>
                  <rect x={-10} y={s.y} width={52} height={s.height + 0.6} />
                </clipPath>
              ))}
            </defs>
            {slices.map((s, idx) => (
              <g key={idx} clipPath={`url(#${clipId}-band-${idx})`} transform={`translate(${s.dx} 0)`}>
                {art}
              </g>
            ))}
          </>
        ) : (
          art
        )}
      </svg>
      {showLabel && (
        <span className="text-lg font-extrabold tracking-tight text-[var(--foreground)] md:text-xl">
          Corpus
        </span>
      )}
    </span>
  );
};

// Replicates ProductLab's calligraphic stroke-drawn display lettering (`nl` / `na`) adapted to Corpus
export const CalligraphicWordmark: React.FC<{
  text: string;
  play?: boolean;
  className?: string;
}> = ({ text, play = true, className = '' }) => {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(wrapRef, { once: true, amount: 0.05 });

  return (
    <span ref={wrapRef} className={`relative inline-flex items-center ${className}`}>
      <motion.span
        initial={play ? { clipPath: 'inset(-15% 100% -20% 0)', opacity: 0.4 } : false}
        animate={
          !play || inView
            ? { clipPath: 'inset(-15% -5% -20% -5%)', opacity: 1 }
            : { clipPath: 'inset(-15% 100% -20% 0)', opacity: 0.4 }
        }
        transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        className="inline-block"
      >
        {text}
      </motion.span>
    </span>
  );
};
