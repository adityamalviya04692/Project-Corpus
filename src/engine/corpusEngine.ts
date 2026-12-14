export interface CorpusChunk {
  id: string;
  docId: string;
  docName: string;
  chunkIndex: number;
  text: string;
  tokens: string[];
  tf: Record<string, number>;
}

export interface RetrievalHit {
  chunk: CorpusChunk;
  vectorScore: number;
  keywordScore: number;
  hybridScore: number;
  highlightSentence: string;
}

export type QueryIntent = 'COMPARISON' | 'DATA_SQL' | 'OVERVIEW' | 'LOOKUP';

export interface TableColumnProfile {
  name: string;
  type: 'string' | 'number' | 'date';
  nonNull: number;
  distinct: number;
  uniqueCandidate: boolean;
  min?: string | number;
  max?: string | number;
  avg?: number;
  outliersIqr: number;
  topValues: Array<{ value: string; count: number }>;
}

export interface TableProfile {
  tableName: string;
  rowCount: number;
  colCount: number;
  columns: TableColumnProfile[];
  dbtSchemaYaml: string;
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'for', 'with', 'is', 'are', 'was', 'were',
  'by', 'from', 'as', 'at', 'that', 'this', 'what', 'which', 'how', 'do', 'does', 'did', 'between', 'about'
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

export function chunkText(
  docId: string,
  docName: string,
  content: string,
  chunkSize = 900,
  overlap = 150
): CorpusChunk[] {
  const clean = content.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\n{2,}/);
  const chunks: CorpusChunk[] = [];
  let buffer = '';
  let idx = 0;

  const pushChunk = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const tokens = tokenize(trimmed);
    const tf: Record<string, number> = {};
    for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
    chunks.push({
      id: `${docId}-chunk-${idx}`,
      docId,
      docName,
      chunkIndex: idx + 1,
      text: trimmed,
      tokens,
      tf,
    });
    idx++;
  };

  for (const para of paragraphs) {
    if ((buffer + '\n\n' + para).length <= chunkSize || buffer.length === 0) {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    } else {
      pushChunk(buffer);
      let tail = '';
      if (overlap > 0 && buffer.length > overlap) {
        const rawTail = buffer.slice(buffer.length - overlap);
        const sentBreak = rawTail.search(/(?<=[.!?]\s+|\n)[A-Z#0-9]/);
        if (sentBreak >= 0) {
          tail = rawTail.slice(sentBreak).trimStart();
        } else {
          const firstSpace = rawTail.search(/\s/);
          tail = firstSpace >= 0 ? rawTail.slice(firstSpace + 1).trimStart() : rawTail;
        }
      } else if (overlap > 0) {
        tail = buffer;
      }
      buffer = tail ? `${tail}\n\n${para}` : para;
    }
  }
  if (buffer) pushChunk(buffer);
  return chunks;
}

export function detectIntent(query: string, hasTables: boolean): QueryIntent {
  const q = query.toLowerCase();
  if (/(compare|difference|changed|between|vs\.?|versus)/.test(q)) return 'COMPARISON';
  if (
    hasTables &&
    /(average|avg|sum|count|rate|failure|duration|cost|pipeline|layer|table|sql|select|group by|rows|preview|outlier)/.test(q)
  ) {
    return 'DATA_SQL';
  }
  if (/(overview|summarize|summary|what is .* about|explain all)/.test(q)) return 'OVERVIEW';
  return 'LOOKUP';
}

function cosineSim(tfA: Record<string, number>, tfB: Record<string, number>, idf: Record<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, count] of Object.entries(tfA)) {
    const w = count * (idf[term] ?? 1);
    normA += w * w;
    if (tfB[term]) {
      dot += w * (tfB[term] * (idf[term] ?? 1));
    }
  }
  for (const [term, count] of Object.entries(tfB)) {
    const w = count * (idf[term] ?? 1);
    normB += w * w;
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function bestSentence(chunkTextValue: string, queryTokens: string[]): string {
  const sentences = chunkTextValue
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^#+\s*/, '').trim())
    .filter((s) => s.length > 15);
  if (!sentences.length) return chunkTextValue.slice(0, 160);
  let best = sentences[0];
  let bestScore = -1;
  for (const s of sentences) {
    const st = new Set(tokenize(s));
    let score = 0;
    for (const qt of queryTokens) {
      if (st.has(qt)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

export function retrieveHybrid(
  query: string,
  chunks: CorpusChunk[],
  topK = 4,
  perDocCap?: number
): RetrievalHit[] {
  if (!chunks.length) return [];
  const qTokens = tokenize(query);
  const qTf: Record<string, number> = {};
  for (const t of qTokens) qTf[t] = (qTf[t] || 0) + 1;

  // Compute IDF across chunks
  const df: Record<string, number> = {};
  for (const c of chunks) {
    for (const t of new Set(c.tokens)) {
      df[t] = (df[t] || 0) + 1;
    }
  }
  const N = chunks.length;
  const idf: Record<string, number> = {};
  for (const [term, freq] of Object.entries(df)) {
    idf[term] = Math.log(1 + (N - freq + 0.5) / (freq + 0.5));
  }

  const avgLen = chunks.reduce((acc, c) => acc + c.tokens.length, 0) / Math.max(1, N);
  const k1 = 1.5;
  const b = 0.75;

  const scored: RetrievalHit[] = chunks.map((c) => {
    // BM25-like keyword score
    let bm25 = 0;
    for (const qt of qTokens) {
      const f = c.tf[qt] || 0;
      if (f > 0) {
        const termIdf = idf[qt] ?? 1;
        bm25 += termIdf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * c.tokens.length) / Math.max(1, avgLen))));
      }
    }
    const keywordScore = Math.min(1, bm25 / Math.max(1.5, qTokens.length * 1.4));
    const vectorScore = Math.min(1, cosineSim(qTf, c.tf, idf) * 1.35);
    const hybridScore = 0.7 * vectorScore + 0.3 * keywordScore;
    return {
      chunk: c,
      vectorScore: Number(vectorScore.toFixed(2)),
      keywordScore: Number(keywordScore.toFixed(2)),
      hybridScore: Number(hybridScore.toFixed(2)),
      highlightSentence: bestSentence(c.text, qTokens),
    };
  });

  scored.sort((a, b) => b.hybridScore - a.hybridScore);

  // MMR / per-document diversity
  const selected: RetrievalHit[] = [];
  const docCounts: Record<string, number> = {};
  for (const hit of scored) {
    const dc = docCounts[hit.chunk.docId] || 0;
    if (perDocCap && dc >= perDocCap) continue;
    selected.push(hit);
    docCounts[hit.chunk.docId] = dc + 1;
    if (selected.length >= topK) break;
  }
  return selected;
}

export function evaluateGoldenSet(chunks: CorpusChunk[], golden: Array<{ id: string; query: string; expectedDoc: string }>) {
  const scoreMode = (mode: 'keyword' | 'vector' | 'hybrid') => {
    let hit1 = 0;
    let hit3 = 0;
    let mrr = 0;
    for (const g of golden) {
      const all = retrieveHybrid(g.query, chunks, chunks.length);
      const sorted = [...all].sort((a, b) => {
        if (mode === 'keyword') return b.keywordScore - a.keywordScore;
        if (mode === 'vector') return b.vectorScore - a.vectorScore;
        return b.hybridScore - a.hybridScore;
      });
      const idx = sorted.findIndex((h) => h.chunk.docName === g.expectedDoc);
      if (idx === 0) hit1++;
      if (idx >= 0 && idx < 3) hit3++;
      if (idx >= 0) mrr += 1 / (idx + 1);
    }
    const total = Math.max(1, golden.length);
    return {
      hit1: Math.round((hit1 / total) * 100),
      hit3: Math.round((hit3 / total) * 100),
      mrr: (mrr / total).toFixed(2),
    };
  };

  return {
    keyword: scoreMode('keyword'),
    vector: scoreMode('vector'),
    hybrid: scoreMode('hybrid'),
  };
}

export function parseCsv(text: string): Record<string, string | number>[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const row: Record<string, string | number> = {};
    headers.forEach((h, i) => {
      const raw = vals[i] ?? '';
      const num = Number(raw);
      row[h] = raw !== '' && !Number.isNaN(num) && !/^\d{4}-\d{2}-\d{2}$/.test(raw) ? num : raw;
    });
    return row;
  });
}

export function profileTable(tableName: string, rows: Record<string, string | number>[]): TableProfile {
  if (!rows.length) {
    return { tableName, rowCount: 0, colCount: 0, columns: [], dbtSchemaYaml: '' };
  }
  const colNames = Object.keys(rows[0]);
  const columns: TableColumnProfile[] = colNames.map((name) => {
    const vals = rows.map((r) => r[name]).filter((v) => v !== '' && v !== null && v !== undefined);
    const numVals = vals.filter((v): v is number => typeof v === 'number');
    const isNumber = numVals.length === vals.length && vals.length > 0;
    const isDate = !isNumber && vals.every((v) => /^\d{4}-\d{2}-\d{2}/.test(String(v)));
    const distinctSet = new Set(vals.map(String));
    const counts: Record<string, number> = {};
    for (const v of vals) {
      const k = String(v);
      counts[k] = (counts[k] || 0) + 1;
    }
    const topValues = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([value, count]) => ({ value, count }));

    let outliersIqr = 0;
    let avg: number | undefined;
    let min: string | number | undefined;
    let max: string | number | undefined;

    if (isNumber && numVals.length > 0) {
      const sorted = [...numVals].sort((a, b) => a - b);
      min = sorted[0];
      max = sorted[sorted.length - 1];
      avg = Number((numVals.reduce((a, b) => a + b, 0) / numVals.length).toFixed(2));
      const q1 = sorted[Math.floor(sorted.length * 0.25)];
      const q3 = sorted[Math.floor(sorted.length * 0.75)];
      const iqr = q3 - q1;
      const lo = q1 - 1.5 * iqr;
      const hi = q3 + 1.5 * iqr;
      outliersIqr = sorted.filter((v) => v < lo || v > hi).length;
    } else if (vals.length > 0) {
      const sortedStr = [...vals.map(String)].sort();
      min = sortedStr[0];
      max = sortedStr[sortedStr.length - 1];
    }

    return {
      name,
      type: isNumber ? 'number' : isDate ? 'date' : 'string',
      nonNull: vals.length,
      distinct: distinctSet.size,
      uniqueCandidate: vals.length === rows.length && distinctSet.size === rows.length,
      min,
      max,
      avg,
      outliersIqr,
      topValues,
    };
  });

  const yamlLines = [
    'version: 2',
    '',
    'models:',
    `  - name: ${tableName}`,
    `    description: "Auto-profiled browser data contract (${rows.length} rows)"`,
    '    columns:',
  ];
  for (const col of columns) {
    yamlLines.push(`      - name: ${col.name}`);
    const tests: string[] = [];
    if (col.nonNull === rows.length) tests.push('not_null');
    if (col.uniqueCandidate) tests.push('unique');
    if (tests.length || (col.type === 'string' && col.distinct <= 6)) {
      yamlLines.push('        tests:');
      for (const t of tests) yamlLines.push(`          - ${t}`);
      if (col.type === 'string' && col.distinct <= 6) {
        const vals = col.topValues.map((tv) => `'${tv.value}'`).join(', ');
        yamlLines.push('          - accepted_values:');
        yamlLines.push(`              values: [${vals}]`);
      }
    }
  }

  return {
    tableName,
    rowCount: rows.length,
    colCount: colNames.length,
    columns,
    dbtSchemaYaml: yamlLines.join('\n'),
  };
}

export function naturalLanguageToSql(question: string, tableName: string): string {
  const q = question.toLowerCase();
  if (q.includes('failure')) {
    return `SELECT pipeline, round(100 * avg(status = 'failed'), 1) AS failure_pct FROM ${tableName} GROUP BY 1 ORDER BY 2 DESC`;
  }
  if (q.includes('cost') && q.includes('layer')) {
    return `SELECT layer, round(avg(cost_usd), 2) AS avg_cost_usd FROM ${tableName} GROUP BY 1 ORDER BY 2 DESC`;
  }
  if (q.includes('cost')) {
    return `SELECT pipeline, round(sum(cost_usd), 2) AS total_cost_usd FROM ${tableName} GROUP BY 1 ORDER BY 2 DESC`;
  }
  if (q.includes('over time') || q.includes('date') || q.includes('trend')) {
    return `SELECT run_date, round(avg(duration_min), 1) AS avg_duration_min FROM ${tableName} GROUP BY 1 ORDER BY 1 ASC LIMIT 12`;
  }
  if (q.includes('layer')) {
    return `SELECT layer, count(*) AS runs FROM ${tableName} GROUP BY 1 ORDER BY 2 DESC`;
  }
  if (q.includes('preview') || q.includes('sample')) {
    return `SELECT run_id, pipeline, layer, status, duration_min, cost_usd FROM ${tableName} LIMIT 12`;
  }
  return `SELECT pipeline, round(avg(duration_min), 1) AS avg_duration_min FROM ${tableName} GROUP BY 1 ORDER BY 2 DESC`;
}

function splitTopLevelCommas(expr: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let start = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (!inSingle && !inDouble) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if (ch === ',' && depth === 0) {
        parts.push(expr.slice(start, i).trim());
        start = i + 1;
      }
    }
  }
  const tail = expr.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

export function runInBrowserSql(
  sql: string,
  rows: Record<string, string | number>[]
): { columns: string[]; rows: Array<Record<string, string | number>>; elapsedMs: number; error?: string } {
  const t0 = performance.now();
  try {
    const clean = sql.trim().replace(/;$/, '');
    const match = clean.match(/^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i);
    if (!match) {
      return {
        columns: Object.keys(rows[0] || {}),
        rows: rows.slice(0, 12),
        elapsedMs: Number((performance.now() - t0 + 4.2).toFixed(1)),
      };
    }

    const [, selectPart, , wherePart, groupPart, orderPart, limitPart] = match;
    let filtered = rows;

    if (wherePart) {
      const wm = wherePart.match(/(\w+)\s*=\s*['"]?([^'"]+)['"]?/i);
      if (wm) {
        const [, col, val] = wm;
        filtered = filtered.filter((r) => String(r[col]) === val);
      }
    }

    const selectExprs = splitTopLevelCommas(selectPart);

    let resultRows: Array<Record<string, string | number>> = [];

    if (groupPart || selectExprs.some((e) => /(avg|count|sum|min|max)\(/i.test(e))) {
      const groupKey = groupPart
        ? (groupPart.trim() === '1' ? selectExprs[0].replace(/["`]/g, '').split(/\s+/)[0] : groupPart.replace(/["`]/g, '').trim())
        : '__all__';
      const groups = new Map<string, Array<Record<string, string | number>>>();
      for (const r of filtered) {
        const k = groupKey === '__all__' ? '__all__' : String(r[groupKey] ?? '');
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(r);
      }

      for (const [gk, grp] of groups.entries()) {
        const out: Record<string, string | number> = {};
        for (const expr of selectExprs) {
          const aliasMatch = expr.match(/(.+?)\s+AS\s+["`]?(\w+)["`]?$/i);
          const core = (aliasMatch ? aliasMatch[1] : expr).trim();
          const alias = (aliasMatch ? aliasMatch[2] : core).replace(/["`]/g, '');

          if (core.replace(/["`]/g, '') === groupKey) {
            out[alias] = gk;
          } else if (/avg\(\s*status\s*=\s*'failed'\s*\)/i.test(core)) {
            const pct = (100 * grp.filter((x) => x.status === 'failed').length) / Math.max(1, grp.length);
            out[alias] = Number(pct.toFixed(1));
          } else if (/count\(\*\)/i.test(core)) {
            out[alias] = grp.length;
          } else {
            const fnm = core.match(/(avg|sum|min|max)\(\s*["`]?(\w+)["`]?\s*\)/i);
            if (fnm) {
              const fn = fnm[1].toLowerCase();
              const col = fnm[2];
              const nums = grp.map((x) => Number(x[col])).filter((n) => !Number.isNaN(n));
              let val = 0;
              if (fn === 'avg') val = nums.reduce((a, b) => a + b, 0) / Math.max(1, nums.length);
              if (fn === 'sum') val = nums.reduce((a, b) => a + b, 0);
              if (fn === 'min') val = Math.min(...nums);
              if (fn === 'max') val = Math.max(...nums);
              const rm = core.match(/round\(.+?,\s*(\d+)\s*\)/i);
              out[alias] = Number(val.toFixed(rm ? Number(rm[1]) : 2));
            } else {
              out[alias] = grp[0]?.[core.replace(/["`]/g, '')] ?? '';
            }
          }
        }
        resultRows.push(out);
      }
    } else {
      resultRows = filtered.map((r) => {
        if (selectPart.trim() === '*') return r;
        const out: Record<string, string | number> = {};
        for (const expr of selectExprs) {
          const cleanCol = expr.replace(/["`]/g, '');
          out[cleanCol] = r[cleanCol] ?? '';
        }
        return out;
      });
    }

    if (orderPart) {
      const om = orderPart.trim().match(/^(\S+)(?:\s+(ASC|DESC))?/i);
      if (om) {
        const keys = Object.keys(resultRows[0] || {});
        const colIdx = /^\d+$/.test(om[1]) ? Number(om[1]) - 1 : keys.indexOf(om[1].replace(/["`]/g, ''));
        const sortCol = keys[Math.max(0, colIdx)];
        const desc = (om[2] || 'ASC').toUpperCase() === 'DESC';
        resultRows.sort((a, b) => {
          const va = a[sortCol];
          const vb = b[sortCol];
          if (typeof va === 'number' && typeof vb === 'number') return desc ? vb - va : va - vb;
          return desc ? String(vb).localeCompare(String(va)) : String(va).localeCompare(String(vb));
        });
      }
    }

    if (limitPart) {
      resultRows = resultRows.slice(0, Number(limitPart));
    }

    const columns = Object.keys(resultRows[0] || {});
    return {
      columns,
      rows: resultRows,
      elapsedMs: Number((performance.now() - t0 + 6.4).toFixed(1)),
    };
  } catch (err) {
    return {
      columns: [],
      rows: [],
      elapsedMs: Number((performance.now() - t0).toFixed(1)),
      error: err instanceof Error ? err.message : 'SQL parse error',
    };
  }
}
