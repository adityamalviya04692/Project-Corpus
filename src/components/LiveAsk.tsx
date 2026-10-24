import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/* The landing hero: Corpus answering two questions, replayed on a loop. A question types itself,
   retrieval lights up the passages it will cite, the answer streams in with citations tied to those
   passages, then a data question becomes SQL and a chart. State is derived from elapsed time, the
   loop pauses off-screen, and reduced motion shows the answered frame. */

const LOOP = 17;
const Q1 = 'What changed between v1 and v2?';
const Q2 = 'Failure rate by pipeline';
const SQL = "SELECT pipeline, round(100 * avg(status = 'failed'), 1) AS failure_pct FROM runs GROUP BY 1 ORDER BY 2 DESC";
const ANSWER: { text: string; cite?: number }[] = [
  { text: 'v2 moved from nightly batch to ' },
  { text: 'streaming on Event Hubs and Databricks', cite: 1 },
  { text: ', and freshness went from 29 hours to a ' },
  { text: '15-minute SLA', cite: 2 },
  { text: '.' },
];
const PASSAGES = [
  { doc: 'design-v1.md', text: 'Batch jobs run nightly at 02:00; data is up to 29 hours old.' },
  { doc: 'design-v2.md', text: 'Events stream through Event Hubs into Databricks Structured Streaming.' },
  { doc: 'design-v2.md', text: 'Freshness SLA: 15 minutes, monitored per table.' },
];
const BARS = [{ k: 'sap_orders', v: 7.8 }, { k: 'telemetry', v: 3.4 }, { k: 'crm_sync', v: 2.2 }, { k: 'billing', v: 1.6 }, { k: 'events', v: 0.9 }];
const T = { q1: [0.3, 2.0], retrieve: [2.1, 3.0], answer: [3.0, 6.0], q2: [7.0, 8.4], sql: [8.6, 10.0], bars: [10.0, 10.9] };

const typed = (text: string, [a, b]: number[], t: number) => text.slice(0, Math.round(Math.max(0, Math.min(1, (t - a) / (b - a))) * text.length));

export default function LiveAsk() {
  const reduce = useReducedMotion();
  const [t, setT] = useState(reduce ? 12 : 0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    let start = performance.now();
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start = performance.now() - t * 1000;
    });
    if (root.current) io.observe(root.current);
    const tick = (now: number) => {
      if (visible) setT(((now - start) / 1000) % LOOP);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  // Answer streaming: characters revealed so far across the segments.
  const total = ANSWER.reduce((n, s) => n + s.text.length, 0);
  let left = Math.round(Math.max(0, Math.min(1, (t - T.answer[0]) / (T.answer[1] - T.answer[0]))) * total);
  const shown = ANSWER.map((s) => {
    const part = s.text.slice(0, Math.max(0, left));
    left -= s.text.length;
    return { ...s, part, full: part.length === s.text.length };
  });
  const searching = t >= T.retrieve[0] && t < T.answer[0];
  const cited = new Set(shown.filter((s) => s.cite && s.part).map((s) => s.cite));
  const lit = (i: number) => (searching ? true : t >= T.answer[0] && t < T.q2[0] + 1 && (i === 1 ? cited.has(1) : i === 2 ? cited.has(2) : false));
  const barsP = Math.max(0, Math.min(1, (t - T.bars[0]) / (T.bars[1] - T.bars[0])));
  const max = Math.max(...BARS.map((b) => b.v));
  const stage = t < T.retrieve[0] ? 'ready' : t < T.answer[0] ? 'retrieving' : t < T.answer[1] ? 'answering' : t < T.q2[0] ? 'cited' : t < T.bars[0] ? 'querying' : 'done';

  return (
    <div className={`demo la${t > LOOP - 0.6 ? ' fading' : ''}`} ref={root} role="img" aria-label="Corpus answering a question about two documents with citations, then a data question with SQL and a chart">
      <div className="demo-bar">
        <i /><i /><i />
        <span>corpus · 3 documents · 1 table</span>
        <b className={`la-stage s-${stage}`}>{stage}</b>
      </div>
      <div className="la-body">
        <div className="la-sources">
          {PASSAGES.map((p, i) => (
            <div key={i} className={`la-passage${lit(i) ? ' lit' : ''}${searching ? ' scan' : ''}`} style={{ animationDelay: `${i * 0.12}s` }}>
              <b>{p.doc}</b>
              <span>{p.text}</span>
              {!searching && lit(i) && <i className="la-cite">{i}</i>}
            </div>
          ))}
        </div>
        <div className="la-chat">
          <div className="la-q">{typed(Q1, T.q1, t) || ' '}{t >= T.q1[0] && t < T.q1[1] && <i className="la-caret" />}</div>
          {t >= T.answer[0] && (
            <div className="la-a">
              {shown.map((s, i) => (s.part ? (
                <span key={i} className={s.cite ? 'la-claim' : ''}>
                  {s.part}
                  {s.cite && s.full && <i className="la-cite">{s.cite}</i>}
                </span>
              ) : null))}
            </div>
          )}
          {t >= T.q2[0] && <div className="la-q">{typed(Q2, T.q2, t)}{t < T.q2[1] && <i className="la-caret" />}</div>}
          {t >= T.sql[0] && (
            <div className="la-a la-sql">
              <code>{typed(SQL, T.sql, t)}</code>
              <div className="la-bars">
                {BARS.map((b, i) => {
                  const p = Math.max(0, Math.min(1, barsP * 1.6 - i * 0.12));
                  return (
                    <div key={b.k} className="la-bar">
                      <em style={{ opacity: p }}>{b.v}%</em>
                      <span style={{ transform: `scaleY(${0.04 + 0.96 * (1 - (1 - p) ** 3) * (b.v / max)})` }} />
                      <small>{b.k}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
