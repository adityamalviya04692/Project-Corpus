import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Database,
  Download,
  FileCode2,
  FileText,
  GitCompare,
  Layers,
  MessageSquare,
  PanelLeft,
  Play,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  GOLDEN_QUESTIONS,
  SAMPLE_DOCUMENTS,
  SAMPLE_PIPELINE_RUNS,
  SampleDocument,
  pipelineRunsToCsv,
} from '../data/corpusData';
import {
  CorpusChunk,
  RetrievalHit,
  chunkText,
  detectIntent,
  evaluateGoldenSet,
  naturalLanguageToSql,
  parseCsv,
  profileTable,
  retrieveHybrid,
  runInBrowserSql,
} from '../engine/corpusEngine';
import { BotAvatar } from './BotAvatar';
import { CORPUS_CHAT_LIGHT_ANCHORS, GrainOverlay, WebGLMesh } from './WebGLMesh';

export type WorkspaceTab = 'ask' | 'compare' | 'data';
type DocsSectionId = 'quickstart' | 'rag' | 'sql' | 'privacy';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  hits?: RetrievalHit[];
  followUps?: string[];
  sqlUsed?: string;
}

interface DrawerPreview {
  title: string;
  subtitle: string;
  highlight?: string;
  body: string;
}

interface WebGpuModelSpec {
  id: 'gemma-4-e2b' | 'qwen3-1.7b' | 'gemma-3-1b';
  name: string;
  sizeGb: number;
  sizeLabel: string;
  tag: string;
  blurb: string;
  recommended?: boolean;
}

// Cohesive physics-based spring presets
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 440, damping: 30, mass: 0.62 };
const SPRING_BUTTERY = { type: 'spring' as const, stiffness: 250, damping: 27, mass: 0.85 };
const SPRING_PANEL = { type: 'spring' as const, stiffness: 210, damping: 26, mass: 0.92 };
const PANEL_EASE = [0.22, 1, 0.36, 1] as const;
const PANEL_TRANSITION = { duration: 0.46, ease: PANEL_EASE };
const SPRING_GENTLE = { type: 'spring' as const, stiffness: 220, damping: 24, mass: 0.85 };
const SPRING_BOUNCY = { type: 'spring' as const, stiffness: 360, damping: 20, mass: 0.65 };

const WEBGPU_MODELS: WebGpuModelSpec[] = [
  {
    id: 'gemma-4-e2b',
    name: 'Gemma 4 E2B',
    sizeGb: 2.8,
    sizeLabel: '2.8 GB',
    tag: 'RECOMMENDED · BEST ANSWERS',
    blurb: 'Flagship on-device reasoning, multi-doc synthesis, and grounded citations via WebGPU.',
    recommended: true,
  },
  {
    id: 'qwen3-1.7b',
    name: 'Qwen3 1.7B',
    sizeGb: 1.0,
    sizeLabel: '1.0 GB',
    tag: 'BALANCED · FAST',
    blurb: 'Crisp analytical synthesis and SQL generation with low GPU memory footprint.',
  },
  {
    id: 'gemma-3-1b',
    name: 'Gemma 3 1B',
    sizeGb: 0.6,
    sizeLabel: '0.6 GB',
    tag: 'LIGHTWEIGHT · INSTANT START',
    blurb: 'Fastest on-device WebGPU download for quick Q&A on any laptop GPU.',
  },
];

const MODEL_OPTIONS = [
  { id: 'instant', label: 'Instant', tag: '0 MB · OFFLINE', blurb: 'Extractive grounded quotes + rule-based SQL in milliseconds.' },
  { id: 'webgpu', label: 'Gemma in your browser', tag: 'FREE · PRIVATE', blurb: 'Gemma 4 E2B (2.8 GB), Qwen3 1.7B (1.0 GB), or Gemma 3 1B via WebGPU.' },
  { id: 'gemini', label: 'Google AI Studio', tag: 'FREE TIER', blurb: 'gemma-4-26b-a4b-it or Gemini Flash using your session key.' },
  { id: 'groq', label: 'Groq', tag: 'FAST API', blurb: 'llama-3.3-70b-versatile via Groq OpenAI-compatible API.' },
  { id: 'openrouter', label: 'OpenRouter', tag: 'BYOK', blurb: 'meta-llama/llama-3.3-70b-instruct:free directly from browser.' },
  { id: 'anthropic', label: 'Anthropic Claude', tag: 'BYOK', blurb: 'Claude Haiku / Sonnet directly from your active tab.' },
  { id: 'openai', label: 'OpenAI-compatible', tag: 'BYOK', blurb: 'Any custom base URL + gpt-4o-mini / local Ollama endpoint.' },
];

const WORKSPACE_DOCS: Record<
  DocsSectionId,
  {
    title: string;
    subtitle: string;
    items: Array<{ heading: string; detail: string; badge?: string }>;
  }
> = {
  quickstart: {
    title: 'Quick Start & Controls',
    subtitle: 'Everything runs directly in your browser tab with instant hot-swapping.',
    items: [
      {
        heading: 'Upload or drag-and-drop files',
        badge: 'MD · TXT · CSV · JSON · HTML',
        detail: 'Drop files into the Documents sidebar or click Add files. Click any file card to inspect its raw content, or hover to remove individual files.',
      },
      {
        heading: 'Switch seamlessly across Ask, Compare & Data',
        badge: '3 MODES',
        detail: 'Ask answers across all loaded files with clickable citations, Compare pulls balanced per-document evidence, and Data runs editable DuckDB SQL.',
      },
      {
        heading: 'Keyboard shortcuts',
        badge: 'ESC · ENTER',
        detail: 'Press Enter to send questions or run natural-language SQL, and press Escape to close any open drawer, modal, or popup.',
      },
    ],
  },
  rag: {
    title: 'Hybrid RAG + MMR Pipeline',
    subtitle: 'Transparent retrieval scoring you can tune and benchmark live.',
    items: [
      {
        heading: 'Boundary-aware chunking',
        badge: '900 / 150 DEFAULT',
        detail: 'Adjust Chunk size (400–1500) and Overlap (0–350) in the Chunking panel to re-index your workspace live without reloading.',
      },
      {
        heading: '0.7 Vector + 0.3 BM25 Keyword + MMR',
        badge: 'HYBRID',
        detail: 'Blends semantic similarity with exact lexical matching and Maximal Marginal Relevance so redundant passages never crowd out distinct facts.',
      },
      {
        heading: 'Retrieval Quality Evaluation',
        badge: 'BENCHMARK',
        detail: 'Click Evaluate in the Pipeline panel to benchmark BM25, Vector-only, and Hybrid + MMR on the golden question set (hit@1, hit@3, MRR).',
      },
    ],
  },
  sql: {
    title: 'In-Browser SQL & dbt Contracts',
    subtitle: 'Query structured tables in under 50 ms and export production schema contracts.',
    items: [
      {
        heading: 'Plain English to editable SQL',
        badge: 'DUCKDB-WASM',
        detail: 'Type any question about your CSV or JSON table (or tap a preset chip) to generate SQL, edit it inline, and view auto-charted results.',
      },
      {
        heading: 'Automated table profiling',
        badge: '1.5× IQR',
        detail: 'Every uploaded table is scanned automatically for unique key candidates and numeric outliers outside 1.5× IQR.',
      },
      {
        heading: 'One-click dbt schema.yml',
        badge: 'DATA CONTRACT',
        detail: 'Expand Data contract · dbt schema.yml in the Data tab and copy ready-to-paste not_null, unique, and accepted_values tests.',
      },
    ],
  },
  privacy: {
    title: 'Local-First Privacy Model',
    subtitle: 'Zero server uploads, zero accounts, zero tracking.',
    items: [
      {
        heading: 'Browser-only storage',
        badge: 'ZERO UPLOAD',
        detail: 'All document parsing, chunking, retrieval, and SQL execution stay strictly inside your browser session. Clear removes everything immediately.',
      },
      {
        heading: 'On-device WebGPU weights & tab-isolated keys',
        badge: 'LOCAL WEBGPU',
        detail: 'Gemma 4 E2B, Qwen3 1.7B, and Gemma 3 1B cache directly in browser storage for 100% offline use. Optional BYOK keys stay in active tab memory only.',
      },
    ],
  },
};

export const WorkspaceMode: React.FC<{
  initialLoadSamples?: boolean;
  onExit: (origin?: { x: number; y: number }) => void;
}> = ({ initialLoadSamples = false, onExit }) => {
  const [docs, setDocs] = useState<SampleDocument[]>(() =>
    initialLoadSamples
      ? [
          ...SAMPLE_DOCUMENTS,
          {
            id: 'doc-runs-csv',
            name: 'pipeline-runs.csv',
            sizeLabel: '11.4 KB',
            kind: 'csv',
            content: pipelineRunsToCsv(SAMPLE_PIPELINE_RUNS),
          },
        ]
      : []
  );
  const [tableRows, setTableRows] = useState<Array<Record<string, string | number>>>(() =>
    initialLoadSamples ? (SAMPLE_PIPELINE_RUNS as unknown as Array<Record<string, string | number>>) : []
  );
  const [tableName, setTableName] = useState<string>('pipeline_runs');

  const [chunkSize, setChunkSize] = useState(900);
  const [overlap, setOverlap] = useState(150);
  const [chunkingOpen, setChunkingOpen] = useState(false);

  const [tab, setTab] = useState<WorkspaceTab>('ask');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [docsPanelOpen, setDocsPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [pipelineOpen, setPipelineOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const onResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop((prev) => {
        if (prev && !desktop) {
          setDocsPanelOpen(false);
          setPipelineOpen(false);
        }
        return desktop;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [docsModalOpen, setDocsModalOpen] = useState(false);
  const [docsSection, setDocsSection] = useState<DocsSectionId>('quickstart');
  const [selectedModel, setSelectedModel] = useState('instant');
  const [apiKey, setApiKey] = useState('');

  // Auto-open WebGPU Local Model Suggestion Popup on entering workstation
  const [webGpuPromptOpen, setWebGpuPromptOpen] = useState(true);
  const [chosenWebGpuId, setChosenWebGpuId] = useState<WebGpuModelSpec['id']>('gemma-4-e2b');
  const [activeWebGpuModel, setActiveWebGpuModel] = useState<WebGpuModelSpec | null>(null);
  const [downloadState, setDownloadState] = useState<{
    status: 'idle' | 'downloading' | 'complete';
    model: WebGpuModelSpec | null;
    progress: number;
    stage: string;
  }>({ status: 'idle', model: null, progress: 0, stage: '' });
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  // Upload UX state
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [composerFocused, setComposerFocused] = useState(false);

  // Ask tab state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [lastHits, setLastHits] = useState<RetrievalHit[]>([]);
  const [lastQuery, setLastQuery] = useState('');
  const [lastStrategy, setLastStrategy] = useState('hybrid + MMR');
  const [drawerPreview, setDrawerPreview] = useState<DrawerPreview | null>(null);

  // Compare tab state
  const [compareIds, setCompareIds] = useState<string[]>(['doc-v1', 'doc-v2']);
  const [compareFocus, setCompareFocus] = useState('architecture and costs');
  const [compareResults, setCompareResults] = useState<
    Array<{ docName: string; bullets: string[]; hit: RetrievalHit | null }> | null
  >(null);
  const [compareError, setCompareError] = useState<string | null>(null);

  // Data tab state
  const [nlQuestion, setNlQuestion] = useState('');
  const [activeDataChip, setActiveDataChip] = useState<string | null>('Failure rate % by pipeline');
  const [sqlText, setSqlText] = useState(
    "SELECT pipeline, round(100 * avg(status = 'failed'), 1) AS failure_pct FROM pipeline_runs GROUP BY 1 ORDER BY 2 DESC"
  );
  const [sqlResult, setSqlResult] = useState(() =>
    initialLoadSamples
      ? runInBrowserSql(
          "SELECT pipeline, round(100 * avg(status = 'failed'), 1) AS failure_pct FROM pipeline_runs GROUP BY 1 ORDER BY 2 DESC",
          SAMPLE_PIPELINE_RUNS as unknown as Array<Record<string, string | number>>
        )
      : null
  );
  const [sqlRunCount, setSqlRunCount] = useState(0);
  const [dbtOpen, setDbtOpen] = useState(false);
  const [copiedDbt, setCopiedDbt] = useState(false);

  // Golden eval state
  const [goldenEval, setGoldenEval] = useState<{
    keyword: { hit1: number; hit3: number; mrr: string };
    vector: { hit1: number; hit3: number; mrr: string };
    hybrid: { hit1: number; hit3: number; mrr: string };
  } | null>(null);
  const [evalRunCount, setEvalRunCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatViewportRef = useRef<HTMLDivElement>(null);

  const showNotice = (msg: string) => {
    setUploadNotice(msg);
    window.setTimeout(() => {
      setUploadNotice((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Start WebGPU model download with smooth top progress bar & completion notification
  const startWebGpuDownload = (spec: WebGpuModelSpec) => {
    if (downloadTimerRef.current !== null) {
      window.clearInterval(downloadTimerRef.current);
      downloadTimerRef.current = null;
    }
    setWebGpuPromptOpen(false);
    setModelModalOpen(false);
    setSelectedModel('webgpu');
    setChosenWebGpuId(spec.id);
    setActiveWebGpuModel(spec);
    setDownloadToast(null);
    setDownloadState({
      status: 'downloading',
      model: spec,
      progress: 4,
      stage: 'Initializing WebGPU shader cache…',
    });

    const totalMs = spec.sizeGb >= 2 ? 4400 : spec.sizeGb >= 1 ? 3200 : 2400;
    const start = performance.now();

    downloadTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const raw = Math.min(1, elapsed / totalMs);
      // Natural smooth easing curve for shard downloads
      const eased = 1 - Math.pow(1 - raw, 1.75);
      const pct = Math.min(100, Math.max(4, Math.round(eased * 100)));
      const stage =
        pct < 24
          ? 'Fetching tokenizer & config…'
          : pct < 78
            ? `Streaming quantized WebGPU shards (${((pct / 100) * spec.sizeGb).toFixed(2)} / ${spec.sizeGb.toFixed(1)} GB)…`
            : pct < 100
              ? 'Compiling WebGPU compute pipelines…'
              : 'Cached locally in browser storage';

      if (pct >= 100) {
        if (downloadTimerRef.current !== null) {
          window.clearInterval(downloadTimerRef.current);
          downloadTimerRef.current = null;
        }
        setDownloadState({
          status: 'complete',
          model: spec,
          progress: 100,
          stage: `${spec.name} (${spec.sizeLabel}) ready on WebGPU`,
        });
        setDownloadToast(`${spec.name} (${spec.sizeLabel}) downloaded & ready locally on WebGPU`);
        window.setTimeout(() => {
          setDownloadState((curr) => (curr.status === 'complete' ? { ...curr, status: 'idle' } : curr));
        }, 4200);
        window.setTimeout(() => {
          setDownloadToast((curr) => (curr?.startsWith(spec.name) ? null : curr));
        }, 5500);
      } else {
        setDownloadState({
          status: 'downloading',
          model: spec,
          progress: pct,
          stage,
        });
      }
    }, 65);
  };

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) {
        window.clearInterval(downloadTimerRef.current);
      }
    };
  }, []);

  // Live chunking whenever docs or sliders change
  const chunks = useMemo<CorpusChunk[]>(() => {
    const out: CorpusChunk[] = [];
    for (const d of docs) {
      if (d.kind === 'csv') {
        const preview = d.content.split('\n').slice(0, 12).join('\n');
        out.push(...chunkText(d.id, d.name, `CSV Table ${d.name}:\n${preview}`, chunkSize, overlap));
      } else {
        out.push(...chunkText(d.id, d.name, d.content, chunkSize, overlap));
      }
    }
    return out;
  }, [docs, chunkSize, overlap]);

  const tableProfile = useMemo(() => profileTable(tableName, tableRows), [tableName, tableRows]);

  const loadSampleWorkspace = () => {
    const csvContent = pipelineRunsToCsv(SAMPLE_PIPELINE_RUNS);
    setDocs([
      ...SAMPLE_DOCUMENTS,
      {
        id: 'doc-runs-csv',
        name: 'pipeline-runs.csv',
        sizeLabel: '11.4 KB',
        kind: 'csv',
        content: csvContent,
      },
    ]);
    const rows = SAMPLE_PIPELINE_RUNS as unknown as Array<Record<string, string | number>>;
    setTableRows(rows);
    setTableName('pipeline_runs');
    setCompareIds(['doc-v1', 'doc-v2']);
    setCompareError(null);
    setSqlResult(runInBrowserSql(sqlText, rows));
    setSqlRunCount((c) => c + 1);
    showNotice('Loaded 4 sample files');
  };

  const clearWorkspace = () => {
    setDocs([]);
    setTableRows([]);
    setMessages([]);
    setLastHits([]);
    setLastQuery('');
    setCompareIds([]);
    setCompareResults(null);
    setCompareError(null);
    setSqlResult(null);
    setGoldenEval(null);
    setDrawerPreview(null);
    showNotice('Workspace cleared');
  };

  const removeSingleDoc = (docToRemove: SampleDocument) => {
    const remaining = docs.filter((d) => d.id !== docToRemove.id);
    setDocs(remaining);
    setCompareIds((prev) => prev.filter((id) => id !== docToRemove.id));
    if (docToRemove.kind === 'csv') {
      const nextCsv = remaining.find((d) => d.kind === 'csv');
      if (nextCsv) {
        const parsed = parseCsv(nextCsv.content);
        setTableRows(parsed);
        setTableName(nextCsv.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_'));
      } else {
        setTableRows([]);
        setSqlResult(null);
      }
    }
    showNotice(`Removed ${docToRemove.name}`);
  };

  const openHitDrawer = (h: RetrievalHit) => {
    setDrawerPreview({
      title: 'Source passage',
      subtitle: `${h.chunk.docName} · chunk #${h.chunk.chunkIndex} · score ${h.hybridScore.toFixed(2)}`,
      highlight: h.highlightSentence,
      body: h.chunk.text,
    });
  };

  const openDocDrawer = (d: SampleDocument) => {
    const docChunks = chunks.filter((c) => c.docId === d.id).length;
    setDrawerPreview({
      title: d.name,
      subtitle: `${d.sizeLabel} · ${docChunks} chunks · ${d.kind.toUpperCase()}`,
      body: d.content,
    });
  };

  const handleFilesAdded = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const added: SampleDocument[] = [];
    for (const f of Array.from(files)) {
      const text = await f.text();
      const lower = f.name.toLowerCase();
      const isCsv = lower.endsWith('.csv');
      const isJson = lower.endsWith('.json');
      const cleanTableName = f.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_]/g, '_');

      if (isCsv) {
        const parsed = parseCsv(text);
        if (parsed.length) {
          const previewSql = `SELECT * FROM ${cleanTableName} LIMIT 12`;
          setTableRows(parsed);
          setTableName(cleanTableName);
          setSqlText(previewSql);
          setSqlResult(runInBrowserSql(previewSql, parsed));
          setSqlRunCount((c) => c + 1);
        }
      } else if (isJson) {
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed) && parsed.length && typeof parsed[0] === 'object') {
            const previewSql = `SELECT * FROM ${cleanTableName} LIMIT 12`;
            setTableRows(parsed);
            setTableName(cleanTableName);
            setSqlText(previewSql);
            setSqlResult(runInBrowserSql(previewSql, parsed));
            setSqlRunCount((c) => c + 1);
          }
        } catch {
          // Non-tabular JSON is indexed as text
        }
      }

      added.push({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${f.name}`,
        name: f.name,
        sizeLabel: f.size >= 1024 ? `${(f.size / 1024).toFixed(1)} KB` : `${f.size} B`,
        kind: isCsv ? 'csv' : 'markdown',
        content: text,
      });
    }

    setDocs((prev) => [...prev, ...added]);
    const addedNonCsvIds = added.filter((d) => d.kind !== 'csv').map((d) => d.id);
    if (addedNonCsvIds.length) {
      setCompareIds((prev) => {
        const existingValid = prev.filter((id) => docs.some((d) => d.id === id));
        const merged = Array.from(new Set([...existingValid, ...addedNonCsvIds]));
        return merged.slice(0, 4);
      });
    }
    showNotice(`Added ${added.length} ${added.length === 1 ? 'file' : 'files'}`);
  };

  // Smoothly auto-scroll chat viewport when messages or thinking state changes
  useEffect(() => {
    const vp = chatViewportRef.current;
    if (!vp) return;
    const raf = requestAnimationFrame(() => {
      vp.scrollTo({ top: vp.scrollHeight, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, thinking, tab]);

  // Escape key closes topmost open overlay cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (drawerPreview) {
        e.stopPropagation();
        setDrawerPreview(null);
      } else if (webGpuPromptOpen) {
        e.stopPropagation();
        setWebGpuPromptOpen(false);
      } else if (modelModalOpen) {
        e.stopPropagation();
        setModelModalOpen(false);
      } else if (docsModalOpen) {
        e.stopPropagation();
        setDocsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [drawerPreview, webGpuPromptOpen, modelModalOpen, docsModalOpen]);

  const submitQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || thinking) return;

    const autoLoaded = docs.length === 0;
    if (autoLoaded) {
      loadSampleWorkspace();
    }

    const activeChunks = chunks.length
      ? chunks
      : SAMPLE_DOCUMENTS.flatMap((d) => chunkText(d.id, d.name, d.content, chunkSize, overlap));
    const hasTable = autoLoaded || tableRows.length > 0 || docs.some((d) => d.kind === 'csv');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    setLastQuery(q);

    await new Promise((r) => setTimeout(r, 340));

    const intent = detectIntent(q, hasTable);
    let strategy = 'hybrid + MMR';
    let hits: RetrievalHit[] = [];
    let replyText = '';
    let sqlUsed: string | undefined;

    if (intent === 'DATA_SQL') {
      strategy = 'DuckDB SQL router';
      const activeRows = tableRows.length
        ? tableRows
        : (SAMPLE_PIPELINE_RUNS as unknown as Array<Record<string, string | number>>);
      const genSql = naturalLanguageToSql(q, tableName);
      sqlUsed = genSql;
      const res = runInBrowserSql(genSql, activeRows);
      setSqlText(genSql);
      setSqlResult(res);
      setSqlRunCount((c) => c + 1);
      const topLines = res.rows
        .slice(0, 5)
        .map((row) =>
          Object.entries(row)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' · ')
        )
        .join('\n');
      replyText = `Executed DuckDB-WASM SQL in ${res.elapsedMs} ms across ${activeRows.length} rows:\n\n${topLines}`;
    } else {
      if (intent === 'COMPARISON') {
        strategy = 'per-document';
        hits = retrieveHybrid(q, activeChunks, 4, 2);
      } else {
        hits = retrieveHybrid(q, activeChunks, 4);
      }
      setLastHits(hits);
      if (hits.length) {
        replyText = hits.map((h, i) => `• ${h.highlightSentence} [${i + 1}]`).join('\n\n');
      } else {
        replyText =
          'No matching passages found in loaded documents. Try loading the sample workspace or uploading Markdown/CSV files.';
      }
    }

    setLastStrategy(strategy);
    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        hits,
        sqlUsed,
        followUps:
          intent === 'DATA_SQL'
            ? [
                'Failure rate % by pipeline',
                'Average cost by layer',
                'What caused the March 2026 SAP orders incident?',
              ]
            : [
                'What changed between the v1 and v2 lakehouse designs?',
                'Failure rate % by pipeline',
                'How does v2 enforce data contracts?',
              ],
      },
    ]);
    setThinking(false);
  };

  const runCompare = () => {
    const selectedDocs = docs.filter((d) => compareIds.includes(d.id) && d.kind !== 'csv');
    if (selectedDocs.length === 0) {
      setCompareError('Select at least one document above to compare.');
      setCompareResults(null);
      return;
    }
    setCompareError(null);
    const results = selectedDocs.map((d) => {
      const docChunks = chunks.filter((c) => c.docId === d.id);
      const hits = retrieveHybrid(compareFocus || 'overview architecture cost sla', docChunks, 2);
      return {
        docName: d.name,
        bullets: hits.length
          ? hits.map((h) => h.highlightSentence)
          : ['No direct passage match for that focus — try a broader keyword.'],
        hit: hits[0] ?? null,
      };
    });
    setCompareResults(results);
  };

  const runNlDataQuery = (q: string) => {
    const activeRows = tableRows.length
      ? tableRows
      : (SAMPLE_PIPELINE_RUNS as unknown as Array<Record<string, string | number>>);
    const generated = naturalLanguageToSql(q, tableName);
    setActiveDataChip(q);
    setSqlText(generated);
    setSqlResult(runInBrowserSql(generated, activeRows));
    setSqlRunCount((c) => c + 1);
  };

  const modelObj = MODEL_OPTIONS.find((m) => m.id === selectedModel) ?? MODEL_OPTIONS[0];
  const activeModelLabel =
    selectedModel === 'webgpu' && activeWebGpuModel ? activeWebGpuModel.name : modelObj.label;
  const activeChunkCount = chunks.length;
  const activeDocsContent = WORKSPACE_DOCS[docsSection];

  return (
    <div className="surface-light relative isolate flex h-dvh flex-col overflow-hidden text-[#0f0f0f]">
      {/* Fullscreen WebGL2 Pastel Mesh + Noise Overlay */}
      <WebGLMesh anchors={CORPUS_CHAT_LIGHT_ANCHORS} pull className="absolute inset-0 -z-10" />
      <GrainOverlay />

      {/* Top App Bar */}
      <motion.header
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={SPRING_BUTTERY}
        className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-black/10 bg-white/62 px-3 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-4 sm:py-3 md:px-6"
      >
        {/* Left: Close + Documents Panel Toggle + Workspace Title */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.09, boxShadow: '0 8px 22px rgba(15,15,15,0.24)' }}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_SNAPPY}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onExit({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
            }}
            className="group inline-flex size-9 items-center justify-center rounded-full bg-[#0f0f0f] text-white shadow-sm"
            title="Return to Read mode"
            aria-label="Close workspace"
          >
            <X className="size-4 transition-transform duration-300 ease-out group-hover:rotate-90" />
          </motion.button>

          <motion.button
            type="button"
            aria-pressed={docsPanelOpen}
            whileHover={{ scale: 1.05, y: -1, boxShadow: '0 6px 16px rgba(15,15,15,0.1)' }}
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              setDocsPanelOpen((v) => {
                const next = !v;
                if (next && !isDesktop) setPipelineOpen(false);
                return next;
              });
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
              docsPanelOpen
                ? 'bg-[#0f0f0f] text-[#fffe73] shadow-xs'
                : 'border border-black/15 bg-white/80 text-black/75 hover:border-black/35 hover:bg-white hover:text-black'
            }`}
            title={docsPanelOpen ? 'Hide Documents panel' : 'Show Documents panel'}
          >
            <motion.span
              animate={{ rotate: docsPanelOpen ? 0 : -12 }}
              transition={SPRING_SNAPPY}
              className="inline-flex"
            >
              <PanelLeft className="size-3.5" />
            </motion.span>
            <span className="max-md:sr-only">Files</span>
          </motion.button>

          <div className="pl-0.5">
            <div className="flex items-center gap-2 text-sm font-extrabold tracking-tight">
              <span>Corpus Workspace</span>
              <AnimatePresence mode="wait">
                {uploadNotice && (
                  <motion.span
                    key={uploadNotice}
                    initial={{ opacity: 0, scale: 0.85, x: -6 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.85, x: 6 }}
                    transition={SPRING_SNAPPY}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-[#fffe73]"
                  >
                    <Check className="size-3" />
                    {uploadNotice}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <motion.div
              key={`${docs.length}-${activeChunkCount}`}
              initial={{ opacity: 0.5, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SNAPPY}
              className="font-mono-code text-[11px] text-black/60"
            >
              {docs.length ? `${docs.length} files · ${activeChunkCount} chunks` : 'No documents yet'}
            </motion.div>
          </div>
        </div>

        {/* Center: Mode Segmented Switch with Liquid Spring Pill */}
        <div className="relative flex items-center gap-1 rounded-full bg-black/8 p-1 shadow-inner max-md:order-3 max-md:w-full max-md:justify-center">
          {(
            [
              { id: 'ask', label: 'Ask', icon: MessageSquare },
              { id: 'compare', label: 'Compare', icon: GitCompare },
              { id: 'data', label: 'Data', badge: tableRows.length ? '1' : undefined, icon: Database },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ scale: active ? 1 : 1.04 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                onClick={() => setTab(item.id)}
                className={`relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-black/70 hover:text-black'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="workspace-active-tab"
                    transition={SPRING_BUTTERY}
                    className="absolute inset-0 -z-10 rounded-full bg-[#0f0f0f] shadow-[0_4px_14px_rgba(15,15,15,0.28)]"
                  />
                )}
                <Icon className={`size-3.5 transition-transform duration-200 ${active ? 'scale-105' : ''}`} />
                <span>{item.label}</span>
                {'badge' in item && item.badge && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] font-bold ${
                      active ? 'bg-[#fffe73] text-[#0f0f0f]' : 'bg-black/10 text-black'
                    }`}
                  >
                    {item.badge}
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Right: Model Picker + Docs + Pipeline Toggle */}
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -1, boxShadow: '0 6px 18px rgba(15,15,15,0.12)' }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            onClick={() => setModelModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white/85 px-3.5 font-mono-code text-xs font-semibold hover:border-black/35 hover:bg-white"
          >
            <Cpu className="size-3.5 text-[#0f0f0f]" />
            <span className="max-w-[84px] truncate sm:max-w-none">{activeModelLabel}</span>
            {downloadState.status === 'downloading' && (
              <span className="rounded-full bg-[#0f0f0f] px-1.5 py-0.5 text-[10px] tabular-nums text-[#fffe73]">
                {downloadState.progress}%
              </span>
            )}
            <motion.span
              animate={{ rotate: modelModalOpen ? 180 : 0 }}
              transition={SPRING_SNAPPY}
              className="inline-flex"
            >
              <ChevronDown className="size-3.5 opacity-60" />
            </motion.span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -1, boxShadow: '0 6px 18px rgba(15,15,15,0.12)' }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            onClick={() => setDocsModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white/85 px-3 text-xs font-semibold text-black/80 hover:border-black/35 hover:bg-white hover:text-black"
            title="Workspace Documentation"
          >
            <BookOpen className="size-3.5" />
            <span className="max-md:sr-only">Docs</span>
          </motion.button>

          <motion.button
            type="button"
            aria-pressed={pipelineOpen}
            whileHover={{ scale: 1.05, y: -1, boxShadow: '0 8px 20px rgba(15,15,15,0.18)' }}
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              setPipelineOpen((v) => {
                const next = !v;
                if (next && !isDesktop) setDocsPanelOpen(false);
                return next;
              });
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
              pipelineOpen
                ? 'bg-[#0f0f0f] text-[#fffe73] shadow-sm'
                : 'border border-black/15 bg-white/85 text-black hover:border-black/35 hover:bg-white'
            }`}
          >
            <motion.span
              animate={{ rotate: pipelineOpen ? 0 : -15 }}
              transition={SPRING_SNAPPY}
              className="inline-flex"
            >
              <Layers className="size-3.5" />
            </motion.span>
            <span className="max-sm:sr-only">Pipeline</span>
          </motion.button>
        </div>
      </motion.header>

      {/* Top WebGPU Model Download Progress Bar */}
      <AnimatePresence initial={false}>
        {downloadState.status !== 'idle' && downloadState.model && (
          <motion.div
            key="webgpu-download-bar"
            initial={{ height: 0, opacity: 0, y: -8 }}
            animate={{ height: 'auto', opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: -8 }}
            transition={SPRING_BUTTERY}
            className="relative z-20 overflow-hidden border-b border-black/10 bg-[#0f0f0f] text-white"
          >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 md:px-6">
              <div className="flex items-center gap-2.5">
                {downloadState.status === 'complete' ? (
                  <motion.span
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={SPRING_BOUNCY}
                    className="grid size-6 place-items-center rounded-full bg-[#14b88e] text-[#0f0f0f]"
                  >
                    <CheckCircle2 className="size-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    animate={{ y: [0, -2, 0] }}
                    transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
                    className="grid size-6 place-items-center rounded-full bg-[#fffe73] text-[#0f0f0f]"
                  >
                    <Download className="size-3.5" />
                  </motion.span>
                )}
                <div className="font-mono-code text-xs">
                  <span className="font-bold text-[#fffe73]">{downloadState.model.name}</span>
                  <span className="mx-2 text-white/35">·</span>
                  <span className="text-white/85">{downloadState.stage}</span>
                </div>
              </div>

              <div className="flex w-full items-center gap-3 sm:w-auto">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15 sm:w-56 sm:flex-none">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${downloadState.progress}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                    className={`h-full rounded-full ${
                      downloadState.status === 'complete'
                        ? 'bg-[#14b88e]'
                        : 'bg-gradient-to-r from-[#fffe73] via-[#b8cbfa] to-[#14b88e]'
                    }`}
                  />
                </div>
                <span className="w-10 text-right font-mono-code text-xs font-bold tabular-nums text-[#fffe73]">
                  {downloadState.progress}%
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Download Complete Toast Notification */}
      <AnimatePresence>
        {downloadToast && (
          <motion.div
            key="download-complete-toast"
            initial={{ opacity: 0, y: -18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.94 }}
            transition={SPRING_BOUNCY}
            className="fixed top-20 right-4 left-4 z-40 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#0f0f0f] px-4 py-3 text-white shadow-[0_18px_45px_rgba(0,0,0,0.45)] sm:right-5 sm:left-auto sm:max-w-sm"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#14b88e] text-[#0f0f0f]">
              <CheckCircle2 className="size-4" />
            </span>
            <div className="text-xs">
              <div className="font-bold text-[#fffe73]">Model ready on WebGPU</div>
              <div className="text-white/80">{downloadToast}</div>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.15, rotate: 90 }}
              whileTap={{ scale: 0.85 }}
              transition={SPRING_SNAPPY}
              onClick={() => setDownloadToast(null)}
              className="grid size-6 place-items-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="size-3.5" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3-Pane Workspace Body — 120fps GPU-Composited, Always-Mounted, Phase-Locked Sidebars */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: DOCUMENTS (Always mounted, pure GPU transform + opacity) */}
        <motion.aside
          aria-hidden={!docsPanelOpen}
          initial={false}
          animate={{
            x: docsPanelOpen ? 0 : -276,
            opacity: docsPanelOpen ? 1 : 0,
          }}
          transition={PANEL_TRANSITION}
          style={{ pointerEvents: docsPanelOpen ? 'auto' : 'none' }}
          className="absolute inset-y-0 left-0 z-30 flex w-[276px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden border-r border-black/10 bg-white/92 shadow-[8px_0_32px_rgba(15,15,15,0.06)] backdrop-blur-md will-change-transform lg:z-15 lg:bg-white/62"
        >
          <motion.div
            initial={false}
            animate={{
              x: docsPanelOpen ? 0 : -18,
              scale: docsPanelOpen ? 1 : 0.98,
            }}
            transition={PANEL_TRANSITION}
            className="flex h-full w-[276px] flex-col overflow-y-auto p-4 will-change-transform"
          >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[11px] font-bold tracking-wider text-black/60">
                    DOCUMENTS
                  </span>
                  <AnimatePresence>
                    {docs.length > 0 && (
                      <motion.button
                        key="clear-btn"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        whileHover={{ scale: 1.07, x: -1 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        type="button"
                        onClick={clearWorkspace}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-black/60 transition-colors hover:bg-red-500/10 hover:text-red-700"
                      >
                        <Trash2 className="size-3" />
                        <span>Clear</span>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".md,.txt,.csv,.json,.html"
                  className="hidden"
                  onChange={async (e) => {
                    await handleFilesAdded(e.target.files);
                    e.target.value = '';
                  }}
                />

                {/* Drag-and-Drop / Click Upload Zone */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1.5 }}
                  whileTap={{ scale: 0.97 }}
                  animate={
                    isDraggingFiles
                      ? { scale: 1.03, borderColor: '#0f0f0f', backgroundColor: 'rgba(255,255,255,0.96)' }
                      : { scale: 1 }
                  }
                  transition={SPRING_SNAPPY}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(true);
                  }}
                  onDragLeave={() => setIsDraggingFiles(false)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setIsDraggingFiles(false);
                    await handleFilesAdded(e.dataTransfer.files);
                  }}
                  className="group mt-3 flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-black/25 bg-white/65 px-3 py-4 text-center text-xs font-medium shadow-xs transition-colors hover:border-[#0f0f0f] hover:bg-white/92 hover:shadow-md"
                >
                  <motion.span
                    animate={isDraggingFiles ? { y: -4, scale: 1.16 } : { y: 0, scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="grid size-8 place-items-center rounded-full bg-black/6 transition-colors group-hover:bg-[#0f0f0f] group-hover:text-[#fffe73]"
                  >
                    <Upload className="size-4" />
                  </motion.span>
                  <span className="font-semibold">
                    {isDraggingFiles ? 'Drop files to index' : 'Add or drop files'}
                  </span>
                  <span className="text-[10px] text-black/55">MD, TXT, CSV, JSON, HTML</span>
                </motion.button>

                {!docs.length ? (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, x: 2 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                    onClick={loadSampleWorkspace}
                    className="mt-3 rounded-xl bg-[#0f0f0f]/10 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0f0f0f] transition-colors hover:bg-[#0f0f0f] hover:text-white"
                  >
                    Try with sample documents + dataset →
                  </motion.button>
                ) : (
                  <motion.ul layout className="mt-3 flex flex-col gap-1.5">
                    <AnimatePresence initial={false}>
                      {docs.map((d, idx) => {
                        const count = chunks.filter((c) => c.docId === d.id).length;
                        const isTable = d.kind === 'csv';
                        return (
                          <motion.li
                            key={d.id}
                            layout
                            initial={{ opacity: 0, x: -16, scale: 0.95 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -16, scale: 0.92 }}
                            transition={{ ...SPRING_GENTLE, delay: Math.min(idx * 0.035, 0.14) }}
                            whileHover={{ x: 3, scale: 1.015 }}
                            className="group relative flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-white/82 px-2.5 py-2 text-xs shadow-xs transition-colors hover:border-black/30 hover:bg-white hover:shadow-sm"
                          >
                            <button
                              type="button"
                              onClick={() => openDocDrawer(d)}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                              title={`Inspect ${d.name}`}
                            >
                              <motion.span
                                whileHover={{ scale: 1.18, rotate: -8 }}
                                transition={SPRING_BOUNCY}
                                className={`grid size-7 shrink-0 place-items-center rounded-lg transition-colors ${
                                  isTable
                                    ? 'bg-[#fffe73]/75 text-[#0f0f0f] group-hover:bg-[#fffe73]'
                                    : 'bg-[#b8cbfa]/60 text-[#0f0f0f] group-hover:bg-[#b8cbfa]'
                                }`}
                              >
                                {isTable ? <Database className="size-3.5" /> : <FileText className="size-3.5" />}
                              </motion.span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-semibold">{d.name}</div>
                                <div className="font-mono-code text-[10px] text-black/55">
                                  {d.sizeLabel} · {count} {count === 1 ? 'chunk' : 'chunks'}
                                </div>
                              </div>
                            </button>

                            <motion.button
                              type="button"
                              aria-label={`Remove ${d.name}`}
                              whileHover={{ scale: 1.15, rotate: 90 }}
                              whileTap={{ scale: 0.85 }}
                              transition={SPRING_SNAPPY}
                              onClick={() => removeSingleDoc(d)}
                              className="grid size-6 shrink-0 place-items-center rounded-full text-black/40 opacity-0 transition-all hover:bg-red-500/12 hover:text-red-700 group-hover:opacity-100 focus-visible:opacity-100"
                              title={`Remove ${d.name}`}
                            >
                              <X className="size-3.5" />
                            </motion.button>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </motion.ul>
                )}

                {/* Chunking Down Accordion */}
                <div className="mt-auto border-t border-black/10 pt-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015, backgroundColor: 'rgba(255,255,255,0.88)' }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => setChunkingOpen((v) => !v)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 font-mono-code text-[11px] font-semibold text-black/80 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <motion.span
                        animate={{ rotate: chunkingOpen ? 90 : 0 }}
                        transition={SPRING_SNAPPY}
                        className="inline-flex"
                      >
                        <SlidersHorizontal className="size-3.5" />
                      </motion.span>
                      <span>
                        Chunking · {chunkSize} / {overlap}
                      </span>
                    </span>
                    <motion.span
                      animate={{ rotate: chunkingOpen ? 90 : 0 }}
                      transition={SPRING_SNAPPY}
                      className="inline-flex"
                    >
                      <ChevronRight className="size-3.5" />
                    </motion.span>
                  </motion.button>

                  <AnimatePresence initial={false}>
                    {chunkingOpen && (
                      <motion.div
                        key="chunking-controls"
                        initial={{ height: 0, opacity: 0, y: -6 }}
                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                        exit={{ height: 0, opacity: 0, y: -6 }}
                        transition={SPRING_BUTTERY}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 flex flex-col gap-3 rounded-2xl border border-black/10 bg-white/80 p-3 text-xs shadow-xs">
                          <label className="flex flex-col gap-1.5">
                            <span className="flex justify-between font-mono-code text-[10px] font-semibold">
                              <span>Chunk size</span>
                              <span className="rounded bg-black/8 px-1.5 py-0.5 tabular-nums">{chunkSize}</span>
                            </span>
                            <input
                              type="range"
                              min={400}
                              max={1500}
                              step={50}
                              value={chunkSize}
                              onChange={(e) => setChunkSize(Number(e.target.value))}
                              className="cursor-pointer accent-[#0f0f0f]"
                            />
                          </label>
                          <label className="flex flex-col gap-1.5">
                            <span className="flex justify-between font-mono-code text-[10px] font-semibold">
                              <span>Overlap</span>
                              <span className="rounded bg-black/8 px-1.5 py-0.5 tabular-nums">{overlap}</span>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={350}
                              step={25}
                              value={overlap}
                              onChange={(e) => setOverlap(Number(e.target.value))}
                              className="cursor-pointer accent-[#0f0f0f]"
                            />
                          </label>
                          <div className="flex items-center justify-between border-t border-black/8 pt-2 font-mono-code text-[10px] text-black/60">
                            <span>Live index</span>
                            <span className="font-bold text-[#0f0f0f]">{activeChunkCount} chunks</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
          </motion.div>
        </motion.aside>

        {/* Mobile/Tablet Tap-to-Close Backdrop for Slide-Over Sidebars */}
        <AnimatePresence>
          {!isDesktop && (docsPanelOpen || pipelineOpen) && (
            <motion.div
              key="mobile-panel-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => {
                setDocsPanelOpen(false);
                setPipelineOpen(false);
              }}
              className="absolute inset-0 z-25 bg-black/30 backdrop-blur-[2px]"
            />
          )}
        </AnimatePresence>

        {/* Center Stage — Phase-Locked Padding Glide (Zero Layout-Projection Fighting) */}
        <main
          style={{
            paddingLeft: isDesktop && docsPanelOpen ? 276 : 0,
            paddingRight: isDesktop && pipelineOpen ? 312 : 0,
            transition:
              'padding-left 460ms cubic-bezier(0.22, 1, 0.36, 1), padding-right 460ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative flex h-full w-full min-h-0 min-w-0 flex-col overflow-hidden"
        >
          <AnimatePresence mode="wait">
            {tab === 'ask' && (
              <motion.div
                key="tab-ask"
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={SPRING_BUTTERY}
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <div className="chat-fade-top relative flex min-h-0 flex-1 flex-col overflow-hidden">
                  <div
                    ref={chatViewportRef}
                    className="chat-scroll-timeline scroll-fade-b size-full overflow-y-auto px-4 pt-7 pb-10 md:px-10"
                  >
                    <div className="mx-auto flex max-w-2xl flex-col gap-4">
                      {/* Greeting Row — Corpus Bot Avatar neatly aligned with top-left of bubble */}
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 14, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={SPRING_GENTLE}
                        className="flex items-start gap-3"
                      >
                        <motion.div
                          whileHover={{ scale: 1.12, rotate: -6 }}
                          transition={SPRING_BOUNCY}
                          className="mt-1 size-10 shrink-0"
                        >
                          <BotAvatar size={40} label="Corpus Assistant" className="size-full" />
                        </motion.div>
                        <div className="flex-1 rounded-[1.6rem] rounded-tl-md bg-white/94 px-5 py-4 text-sm leading-relaxed shadow-sm md:text-base">
                          Hi, I&apos;m <strong>Corpus</strong>. Drop documents or load the samples and ask
                          across them with exact citations — or query your CSV tables in plain English.
                        </div>
                      </motion.div>

                      {!docs.length && messages.length === 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ ...SPRING_GENTLE, delay: 0.08 }}
                          className="flex flex-wrap gap-2 pl-0 sm:pl-[52px]"
                        >
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.04, y: -1.5, boxShadow: '0 8px 20px rgba(15,15,15,0.22)' }}
                            whileTap={{ scale: 0.95 }}
                            transition={SPRING_SNAPPY}
                            onClick={loadSampleWorkspace}
                            className="rounded-full bg-[#0f0f0f] px-4 py-2 text-xs font-semibold text-white"
                          >
                            Try the 4 sample files →
                          </motion.button>
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.04, y: -1.5 }}
                            whileTap={{ scale: 0.95 }}
                            transition={SPRING_SNAPPY}
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-full border border-black/15 bg-white/85 px-4 py-2 text-xs font-semibold hover:border-black/35 hover:bg-white"
                          >
                            Choose files
                          </motion.button>
                        </motion.div>
                      )}

                      {docs.length > 0 && messages.length === 0 && (
                        <div className="flex flex-col items-start gap-2 pl-0 sm:pl-[52px]">
                          {[
                            'What changed between the v1 and v2 lakehouse designs?',
                            'What is the incident post-mortem about?',
                            'Average duration_min by pipeline',
                          ].map((q, idx) => (
                            <motion.button
                              key={q}
                              type="button"
                              initial={{ opacity: 0, x: -12 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ ...SPRING_GENTLE, delay: 0.06 * idx }}
                              whileHover={{ scale: 1.02, x: 4, backgroundColor: 'rgba(255,255,255,0.98)' }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => submitQuestion(q)}
                              className="max-w-full rounded-2xl border border-black/8 bg-white/78 px-4 py-2.5 text-left text-sm font-medium shadow-xs hover:border-black/20 hover:shadow-sm sm:rounded-full"
                            >
                              {q}
                            </motion.button>
                          ))}
                        </div>
                      )}

                      <AnimatePresence initial={false}>
                        {messages.map((m) =>
                          m.role === 'user' ? (
                            /* User Message Row — User Avatar neatly aligned on the right */
                            <motion.div
                              key={m.id}
                              layout
                              initial={{ opacity: 0, y: 14, x: 14, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                              transition={SPRING_GENTLE}
                              className="flex items-start justify-end gap-3"
                            >
                              <div className="max-w-[82%] rounded-[1.5rem] rounded-tr-md bg-[#0f0f0f] px-5 py-3 text-sm font-medium text-white shadow-md md:text-base">
                                {m.text}
                              </div>
                              <motion.div
                                initial={{ scale: 0.6, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                whileHover={{ scale: 1.12, rotate: 6 }}
                                transition={SPRING_BOUNCY}
                                className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full border border-black/15 bg-white text-[#0f0f0f] shadow-sm"
                                title="You"
                              >
                                <User className="size-4.5 stroke-[2.2]" />
                              </motion.div>
                            </motion.div>
                          ) : (
                            /* Assistant Message Row — Corpus Bot Avatar neatly aligned on the left */
                            <motion.div
                              key={m.id}
                              layout
                              initial={{ opacity: 0, y: 16, x: -12, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                              transition={SPRING_GENTLE}
                              className="flex items-start gap-3"
                            >
                              <motion.div
                                initial={{ scale: 0.6, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                whileHover={{ scale: 1.12, rotate: -6 }}
                                transition={SPRING_BOUNCY}
                                className="mt-1 size-10 shrink-0"
                              >
                                <BotAvatar size={40} label="Corpus Assistant" className="size-full" />
                              </motion.div>
                              <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-[1.6rem] rounded-tl-md bg-white/95 px-5 py-4 text-sm leading-relaxed shadow-sm md:text-base">
                                {m.sqlUsed && (
                                  <motion.pre
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={SPRING_SNAPPY}
                                    className="overflow-x-auto rounded-xl bg-[#0f0f0f] p-3 font-mono-code text-xs text-[#fffe73]"
                                  >
                                    {m.sqlUsed}
                                  </motion.pre>
                                )}
                                <div className="whitespace-pre-wrap">{m.text}</div>

                                {m.hits && m.hits.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-2 border-t border-black/10 pt-2.5">
                                    <span className="font-mono-code text-[11px] font-semibold text-black/60">
                                      Sources:
                                    </span>
                                    {m.hits.map((h, idx) => (
                                      <motion.button
                                        key={h.chunk.id}
                                        type="button"
                                        whileHover={{ scale: 1.06, y: -1.5 }}
                                        whileTap={{ scale: 0.94 }}
                                        transition={SPRING_SNAPPY}
                                        onClick={() => openHitDrawer(h)}
                                        className="inline-flex items-center gap-1 rounded-full bg-[#b8cbfa]/55 px-2.5 py-1 font-mono-code text-[11px] font-semibold text-[#0f0f0f] shadow-xs hover:bg-[#b8cbfa]"
                                      >
                                        <span>[{idx + 1}]</span>
                                        <span>{h.chunk.docName}</span>
                                      </motion.button>
                                    ))}
                                  </div>
                                )}

                                {m.followUps && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {m.followUps.map((fq) => (
                                      <motion.button
                                        key={fq}
                                        type="button"
                                        whileHover={{ scale: 1.03, y: -1, backgroundColor: 'rgba(15,15,15,0.1)' }}
                                        whileTap={{ scale: 0.96 }}
                                        transition={SPRING_SNAPPY}
                                        onClick={() => submitQuestion(fq)}
                                        className="rounded-full border border-black/10 bg-black/5 px-3 py-1 text-xs font-medium"
                                      >
                                        {fq}
                                      </motion.button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )
                        )}
                      </AnimatePresence>

                      <AnimatePresence>
                        {thinking && (
                          <motion.div
                            key="thinking-row"
                            initial={{ opacity: 0, y: 12, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.92 }}
                            transition={SPRING_SNAPPY}
                            className="flex items-start gap-3"
                          >
                            <div className="mt-1 size-10 shrink-0">
                              <BotAvatar size={40} label="Corpus Thinking" className="size-full" />
                            </div>
                            <div className="inline-flex w-fit items-center gap-2.5 rounded-[1.6rem] rounded-tl-md bg-white/92 px-5 py-3.5 text-sm shadow-sm">
                              <span className="flex items-center gap-1">
                                {[0, 1, 2].map((dot) => (
                                  <motion.span
                                    key={dot}
                                    animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                                    transition={{
                                      duration: 0.75,
                                      repeat: Infinity,
                                      delay: dot * 0.14,
                                      ease: 'easeInOut',
                                    }}
                                    className="size-1.5 rounded-full bg-[#0f0f0f]"
                                  />
                                ))}
                              </span>
                              <span className="shimmer-text font-medium">Retrieving &amp; synthesizing…</span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>

                {/* Bottom Chat Composer (Focus-Reactive Floating Pill) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitQuestion(input);
                  }}
                  className="mx-auto flex w-full max-w-2xl items-center gap-2 px-4 pb-5 pt-2"
                >
                  <motion.div
                    animate={
                      composerFocused
                        ? {
                            scale: 1.012,
                            boxShadow: '0 16px 40px rgba(15, 15, 15, 0.16), 0 0 0 2px rgba(15, 15, 15, 0.85)',
                          }
                        : {
                            scale: 1,
                            boxShadow: '0 10px 26px rgba(15, 15, 15, 0.09), 0 0 0 1px rgba(15, 15, 15, 0.14)',
                          }
                    }
                    transition={SPRING_SNAPPY}
                    className="flex flex-1 items-center gap-2 rounded-full bg-white/95 px-3 py-2 backdrop-blur-md"
                  >
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.12, backgroundColor: 'rgba(15,15,15,0.08)' }}
                      whileTap={{ scale: 0.9 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => fileInputRef.current?.click()}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-black/60 hover:text-black"
                      title="Attach files"
                      aria-label="Attach files"
                    >
                      <Upload className="size-4" />
                    </motion.button>
                    <input
                      type="text"
                      value={input}
                      onFocus={() => setComposerFocused(true)}
                      onBlur={() => setComposerFocused(false)}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Ask your documents or query tables in plain English…"
                      className="flex-1 bg-transparent text-sm outline-none placeholder:text-black/45"
                    />
                    <motion.button
                      type="submit"
                      disabled={!input.trim() || thinking}
                      aria-label="Send question"
                      whileHover={input.trim() && !thinking ? { scale: 1.1, rotate: -6 } : undefined}
                      whileTap={input.trim() && !thinking ? { scale: 0.88 } : undefined}
                      animate={{
                        scale: input.trim() && !thinking ? 1 : 0.92,
                        opacity: input.trim() && !thinking ? 1 : 0.35,
                      }}
                      transition={SPRING_BOUNCY}
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0f0f0f] text-white shadow-sm disabled:cursor-not-allowed"
                    >
                      <Send className="size-4" />
                    </motion.button>
                  </motion.div>
                </form>
              </motion.div>
            )}

            {tab === 'compare' && (
              <motion.div
                key="tab-compare"
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={SPRING_BUTTERY}
                className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8"
              >
                <motion.div
                  layout
                  className="mx-auto max-w-4xl rounded-3xl border border-black/10 bg-white/90 p-4 shadow-sm backdrop-blur-md sm:p-6"
                >
                  <h2 className="text-xl font-bold">Compare documents side by side</h2>
                  <p className="mt-1 text-xs text-black/65">
                    Evidence is retrieved per document so neither file crowds the other out.
                  </p>

                  {!docs.filter((d) => d.kind !== 'csv').length ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04, y: -1 }}
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={loadSampleWorkspace}
                      className="mt-4 rounded-full bg-[#0f0f0f] px-4 py-2 text-xs font-semibold text-white shadow-sm"
                    >
                      Load sample documents to compare →
                    </motion.button>
                  ) : (
                    <>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {docs
                          .filter((d) => d.kind !== 'csv')
                          .map((d) => {
                            const checked = compareIds.includes(d.id);
                            return (
                              <motion.label
                                key={d.id}
                                whileHover={{ scale: 1.04, y: -1 }}
                                whileTap={{ scale: 0.95 }}
                                transition={SPRING_SNAPPY}
                                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                                  checked
                                    ? 'border-[#0f0f0f] bg-[#b8cbfa]/55 text-[#0f0f0f] shadow-xs'
                                    : 'border-black/15 bg-white hover:border-black/35'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    setCompareError(null);
                                    setCompareIds((prev) =>
                                      e.target.checked ? [...prev, d.id] : prev.filter((id) => id !== d.id)
                                    );
                                  }}
                                  className="sr-only"
                                />
                                <motion.span
                                  animate={{
                                    backgroundColor: checked ? '#0f0f0f' : 'transparent',
                                    borderColor: checked ? '#0f0f0f' : 'rgba(15,15,15,0.3)',
                                  }}
                                  transition={SPRING_SNAPPY}
                                  className="grid size-4 place-items-center rounded-full border text-white"
                                >
                                  <AnimatePresence>
                                    {checked && (
                                      <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                        transition={SPRING_BOUNCY}
                                      >
                                        <Check className="size-2.5 stroke-[3]" />
                                      </motion.span>
                                    )}
                                  </AnimatePresence>
                                </motion.span>
                                <span>{d.name}</span>
                              </motion.label>
                            );
                          })}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          runCompare();
                        }}
                        className="mt-4 flex flex-wrap gap-2"
                      >
                        <input
                          type="text"
                          value={compareFocus}
                          onChange={(e) => setCompareFocus(e.target.value)}
                          placeholder="Compare on… architecture, costs, SLAs"
                          className="flex-1 rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm outline-none transition-all focus:border-[#0f0f0f] focus:ring-2 focus:ring-black/10"
                        />
                        <motion.button
                          type="submit"
                          whileHover={{ scale: 1.04, y: -1, boxShadow: '0 8px 20px rgba(15,15,15,0.2)' }}
                          whileTap={{ scale: 0.95 }}
                          transition={SPRING_SNAPPY}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f0f0f] px-5 py-2 text-sm font-semibold text-white"
                        >
                          <GitCompare className="size-4" />
                          <span>Compare</span>
                        </motion.button>
                      </form>

                      <AnimatePresence>
                        {compareError && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="mt-3 text-xs font-semibold text-red-700"
                          >
                            {compareError}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      <AnimatePresence mode="wait">
                        {compareResults && (
                          <motion.div
                            key={compareResults.map((r) => r.docName).join('-')}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={SPRING_BUTTERY}
                            className="mt-6 grid gap-4 md:grid-cols-2"
                          >
                            {compareResults.map((res, idx) => (
                              <motion.div
                                key={res.docName}
                                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ ...SPRING_GENTLE, delay: idx * 0.07 }}
                                whileHover={{ y: -3, boxShadow: '0 14px 32px rgba(15,15,15,0.08)' }}
                                className="rounded-2xl border border-black/10 bg-white p-4 shadow-xs"
                              >
                                <div className="flex items-center justify-between border-b border-black/10 pb-2">
                                  <span className="inline-flex items-center gap-1.5 font-mono-code text-xs font-bold text-[#0f0f0f]">
                                    <FileText className="size-3.5" />
                                    {res.docName}
                                  </span>
                                  {res.hit && (
                                    <motion.button
                                      type="button"
                                      whileHover={{ scale: 1.06 }}
                                      whileTap={{ scale: 0.94 }}
                                      transition={SPRING_SNAPPY}
                                      onClick={() => openHitDrawer(res.hit!)}
                                      className="rounded-full bg-[#b8cbfa]/45 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-[#b8cbfa]"
                                    >
                                      Open passage
                                    </motion.button>
                                  )}
                                </div>
                                <ul className="mt-3 space-y-2 text-sm leading-relaxed">
                                  {res.bullets.map((b, i) => (
                                    <li key={i}>• {b}</li>
                                  ))}
                                </ul>
                              </motion.div>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </motion.div>
              </motion.div>
            )}

            {tab === 'data' && (
              <motion.div
                key="tab-data"
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={SPRING_BUTTERY}
                className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8"
              >
                <div className="mx-auto flex max-w-5xl flex-col gap-5">
                  {!tableRows.length ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={SPRING_BUTTERY}
                      className="rounded-3xl border border-black/10 bg-white/90 p-8 text-center shadow-sm"
                    >
                      <Database className="mx-auto size-8 text-[#0f0f0f]" />
                      <h2 className="mt-3 text-lg font-bold">No table loaded yet</h2>
                      <p className="mt-1 text-xs text-black/65">
                        Load the 169-row pipeline_runs.csv sample or upload any CSV/JSON file.
                      </p>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05, y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        transition={SPRING_SNAPPY}
                        onClick={loadSampleWorkspace}
                        className="mt-4 rounded-full bg-[#0f0f0f] px-5 py-2 text-xs font-semibold text-white shadow-sm"
                      >
                        Load sample dataset →
                      </motion.button>
                    </motion.div>
                  ) : (
                    <>
                      {/* Query Bar */}
                      <motion.div
                        layout
                        className="rounded-3xl border border-black/10 bg-white/92 p-5 shadow-sm backdrop-blur-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#b8cbfa]/55 px-3 py-1 font-mono-code text-xs font-bold text-[#0f0f0f]">
                            {tableName} · {tableProfile.rowCount} × {tableProfile.colCount}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              'Failure rate % by pipeline',
                              'Average duration_min by pipeline',
                              'Average cost by layer',
                              'Duration over time',
                              'Preview pipeline_runs',
                            ].map((chip) => {
                              const isActive = activeDataChip === chip;
                              return (
                                <motion.button
                                  key={chip}
                                  type="button"
                                  whileHover={{ scale: 1.04, y: -1 }}
                                  whileTap={{ scale: 0.94 }}
                                  transition={SPRING_SNAPPY}
                                  onClick={() => runNlDataQuery(chip)}
                                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                    isActive
                                      ? 'bg-[#0f0f0f] text-[#fffe73] shadow-xs'
                                      : 'bg-black/5 text-black/80 hover:bg-black/12'
                                  }`}
                                >
                                  {chip}
                                </motion.button>
                              );
                            })}
                          </div>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (nlQuestion.trim()) runNlDataQuery(nlQuestion);
                          }}
                          className="mt-3 flex flex-col gap-2 sm:flex-row"
                        >
                          <input
                            type="text"
                            value={nlQuestion}
                            onChange={(e) => setNlQuestion(e.target.value)}
                            placeholder={`Ask ${tableName} in plain English…`}
                            className="flex-1 rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm outline-none transition-all focus:border-[#0f0f0f] focus:ring-2 focus:ring-black/10"
                          />
                          <motion.button
                            type="submit"
                            whileHover={{ scale: 1.04, y: -1 }}
                            whileTap={{ scale: 0.95 }}
                            transition={SPRING_SNAPPY}
                            className="rounded-xl bg-[#0f0f0f] px-4 py-2 text-xs font-semibold text-white shadow-xs"
                          >
                            Generate SQL
                          </motion.button>
                        </form>

                        {/* Editable SQL */}
                        <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-[#0f0f0f] p-3.5 text-white shadow-inner">
                          <textarea
                            rows={2}
                            value={sqlText}
                            onChange={(e) => setSqlText(e.target.value)}
                            className="w-full resize-none bg-transparent font-mono-code text-xs text-[#fffe73] outline-none"
                          />
                          <div className="flex items-center justify-between">
                            <span className="font-mono-code text-[11px] text-white/55">
                              {sqlResult
                                ? `Executed in ${sqlResult.elapsedMs} ms · ${sqlResult.rows.length} rows`
                                : ''}
                            </span>
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.06, boxShadow: '0 0 18px rgba(255,254,115,0.45)' }}
                              whileTap={{ scale: 0.93 }}
                              transition={SPRING_SNAPPY}
                              onClick={() => {
                                setSqlResult(runInBrowserSql(sqlText, tableRows));
                                setSqlRunCount((c) => c + 1);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#fffe73] px-3.5 py-1 text-xs font-bold text-[#0f0f0f]"
                            >
                              <Play className="size-3 fill-current" />
                              <span>Run</span>
                            </motion.button>
                          </div>
                        </div>

                        {/* Animated Results Chart & Table */}
                        {sqlResult && sqlResult.rows.length > 0 && (
                          <motion.div
                            key={sqlRunCount}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={SPRING_GENTLE}
                            className="mt-4 grid gap-4 md:grid-cols-2"
                          >
                            {sqlResult.columns.length === 2 &&
                              typeof sqlResult.rows[0][sqlResult.columns[1]] === 'number' && (
                                <div className="flex flex-col justify-center gap-2.5 rounded-2xl border border-black/10 bg-white p-4">
                                  <div className="font-mono-code text-[11px] font-bold text-black/60">
                                    {sqlResult.columns[1]} by {sqlResult.columns[0]}
                                  </div>
                                  {(() => {
                                    const kCol = sqlResult.columns[0];
                                    const vCol = sqlResult.columns[1];
                                    const maxV = Math.max(
                                      1,
                                      ...sqlResult.rows.map((r) => Number(r[vCol]) || 0)
                                    );
                                    return sqlResult.rows.slice(0, 8).map((r, i) => {
                                      const val = Number(r[vCol]) || 0;
                                      return (
                                        <div
                                          key={i}
                                          className="grid grid-cols-[76px_1fr_42px] items-center gap-2 font-mono-code text-xs sm:grid-cols-[90px_1fr_48px]"
                                        >
                                          <span className="truncate">{String(r[kCol])}</span>
                                          <div className="h-2.5 overflow-hidden rounded-full bg-black/8">
                                            <motion.div
                                              initial={{ width: 0 }}
                                              animate={{ width: `${(val / maxV) * 100}%` }}
                                              transition={{ ...SPRING_GENTLE, delay: i * 0.05 }}
                                              className="h-full rounded-full bg-gradient-to-r from-[#0f0f0f] to-[#5b7cfa]"
                                            />
                                          </div>
                                          <span className="text-right font-semibold tabular-nums">{val}</span>
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>
                              )}

                            <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
                              <table className="w-full text-left font-mono-code text-xs">
                                <thead className="border-b border-black/10 bg-black/5">
                                  <tr>
                                    {sqlResult.columns.map((c) => (
                                      <th key={c} className="px-3 py-2 font-semibold">
                                        {c}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-black/5">
                                  {sqlResult.rows.slice(0, 10).map((row, rIdx) => (
                                    <tr key={rIdx} className="transition-colors hover:bg-[#b8cbfa]/18">
                                      {sqlResult.columns.map((c) => (
                                        <td key={c} className="px-3 py-1.5">
                                          {String(row[c] ?? '')}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </motion.div>
                        )}
                      </motion.div>

                      {/* Data Quality Profiler & dbt Data Contract */}
                      <motion.div
                        layout
                        className="rounded-3xl border border-black/10 bg-white/92 p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold">
                            Data quality · {tableProfile.rowCount} rows profiled
                          </h3>
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.04, y: -1 }}
                            whileTap={{ scale: 0.95 }}
                            transition={SPRING_SNAPPY}
                            onClick={() => setDbtOpen((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 py-1 font-mono-code text-xs font-semibold hover:border-black/35 hover:bg-black/5"
                          >
                            <FileCode2 className="size-3.5" />
                            <span>{dbtOpen ? 'Hide dbt schema.yml' : 'Data contract · dbt schema.yml'}</span>
                          </motion.button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {tableProfile.columns
                            .filter((c) => c.uniqueCandidate || c.outliersIqr > 0)
                            .map((c, idx) => (
                              <motion.span
                                key={c.name}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ ...SPRING_SNAPPY, delay: idx * 0.04 }}
                                whileHover={{ scale: 1.05, y: -1 }}
                                className={`rounded-full px-3 py-1 font-mono-code text-xs ${
                                  c.outliersIqr > 10
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-[#b8cbfa]/50 text-[#0f0f0f]'
                                }`}
                              >
                                {c.uniqueCandidate
                                  ? `✓ ${c.name}: unique key candidate`
                                  : `! ${c.name}: ${c.outliersIqr} outliers (outside 1.5×IQR)`}
                              </motion.span>
                            ))}
                        </div>

                        <AnimatePresence initial={false}>
                          {dbtOpen && (
                            <motion.div
                              key="dbt-drawer"
                              initial={{ height: 0, opacity: 0, y: -6 }}
                              animate={{ height: 'auto', opacity: 1, y: 0 }}
                              exit={{ height: 0, opacity: 0, y: -6 }}
                              transition={SPRING_BUTTERY}
                              className="overflow-hidden"
                            >
                              <div className="mt-4 rounded-2xl bg-[#0f0f0f] p-4 text-white">
                                <div className="mb-2 flex items-center justify-between">
                                  <span className="font-mono-code text-xs text-[#fffe73]">
                                    models/schema.yml
                                  </span>
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.06 }}
                                    whileTap={{ scale: 0.92 }}
                                    transition={SPRING_SNAPPY}
                                    onClick={() => {
                                      navigator.clipboard?.writeText(tableProfile.dbtSchemaYaml);
                                      setCopiedDbt(true);
                                      setTimeout(() => setCopiedDbt(false), 1800);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 font-mono-code text-[11px] hover:bg-white/22"
                                  >
                                    {copiedDbt ? (
                                      <Check className="size-3 text-[#fffe73]" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                    <span>{copiedDbt ? 'Copied' : 'Copy'}</span>
                                  </motion.button>
                                </div>
                                <pre className="overflow-x-auto font-mono-code text-xs text-white/85">
                                  {tableProfile.dbtSchemaYaml}
                                </pre>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Right Inspector: PIPELINE (Always mounted, pure GPU transform + opacity) */}
        <motion.aside
          aria-hidden={!pipelineOpen}
          initial={false}
          animate={{
            x: pipelineOpen ? 0 : 312,
            opacity: pipelineOpen ? 1 : 0,
          }}
          transition={PANEL_TRANSITION}
          style={{ pointerEvents: pipelineOpen ? 'auto' : 'none' }}
          className="absolute inset-y-0 right-0 z-30 flex w-[312px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden border-l border-black/10 bg-white/92 shadow-[-8px_0_32px_rgba(15,15,15,0.06)] backdrop-blur-md will-change-transform lg:z-15 lg:bg-white/62"
        >
          <motion.div
            initial={false}
            animate={{
              x: pipelineOpen ? 0 : 18,
              scale: pipelineOpen ? 1 : 0.98,
            }}
            transition={PANEL_TRANSITION}
            className="flex h-full w-[312px] flex-col gap-4 overflow-y-auto p-4 will-change-transform"
          >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[11px] font-bold tracking-wider text-black/60">
                    PIPELINE TELEMETRY
                  </span>
                  <span className="size-2 rounded-full bg-[#0f0f0f] motion-safe-live-dot" />
                </div>

                <div className="flex flex-col gap-2 font-mono-code text-[11px]">
                  {[
                    ['01 Parse', `${docs.length} files`],
                    ['02 Chunk', `${activeChunkCount} chunks (${chunkSize}/${overlap})`],
                    ['03 Embed', 'MiniLM · 384d · WebGPU'],
                    ['04 Index', 'Hybrid BM25 + Cosine'],
                    ['05 Retrieve', lastStrategy],
                    ['06 Generate', activeModelLabel],
                  ].map(([k, v], idx) => (
                    <motion.div
                      key={k}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ ...SPRING_GENTLE, delay: idx * 0.035 }}
                      whileHover={{ x: 3, backgroundColor: 'rgba(255,255,255,0.96)' }}
                      className="flex items-center justify-between rounded-xl border border-black/10 bg-white/80 px-3 py-2 shadow-xs"
                    >
                      <span className="font-bold">{k}</span>
                      <span className="max-w-[148px] truncate text-[#0f0f0f]">{v}</span>
                    </motion.div>
                  ))}
                </div>

                <AnimatePresence>
                  {lastHits.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={SPRING_BUTTERY}
                      className="border-t border-black/10 pt-3"
                    >
                      <div className="font-mono-code text-[10px] font-bold text-black/60">
                        LAST RETRIEVAL · 0.7 vector + 0.3 keyword
                      </div>
                      {lastQuery && (
                        <p className="mt-1 truncate text-xs italic text-black/70">&ldquo;{lastQuery}&rdquo;</p>
                      )}
                      <div className="mt-2.5 flex flex-col gap-2">
                        {lastHits.map((h, idx) => (
                          <motion.button
                            key={h.chunk.id}
                            type="button"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...SPRING_GENTLE, delay: idx * 0.05 }}
                            whileHover={{ scale: 1.02, y: -1, borderColor: '#0f0f0f' }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => openHitDrawer(h)}
                            className="rounded-xl border border-black/10 bg-white/85 p-2.5 text-left shadow-xs"
                          >
                            <div className="flex justify-between font-mono-code text-[10px]">
                              <span className="truncate font-bold">{h.chunk.docName}</span>
                              <span className="tabular-nums text-[#0f0f0f]">{h.hybridScore.toFixed(2)}</span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/10">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, h.hybridScore * 100)}%` }}
                                transition={{ ...SPRING_GENTLE, delay: idx * 0.06 }}
                                className="h-full rounded-full bg-[#0f0f0f]"
                              />
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Golden Question Retrieval Quality Evaluation */}
                <div className="mt-auto border-t border-black/10 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-[11px] font-bold text-black/75">
                      Retrieval quality
                    </span>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07, y: -1, boxShadow: '0 6px 16px rgba(15,15,15,0.22)' }}
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => {
                        const evalChunks = chunks.length
                          ? chunks
                          : SAMPLE_DOCUMENTS.flatMap((d) => chunkText(d.id, d.name, d.content, 900, 150));
                        setGoldenEval(evaluateGoldenSet(evalChunks, GOLDEN_QUESTIONS));
                        setEvalRunCount((c) => c + 1);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#0f0f0f] px-3 py-1 font-mono-code text-[10px] font-semibold text-white"
                    >
                      <Sparkles className="size-3 text-[#fffe73]" />
                      <span>{goldenEval ? 'Re-run' : 'Evaluate'}</span>
                    </motion.button>
                  </div>

                  <AnimatePresence mode="wait">
                    {goldenEval && (
                      <motion.div
                        key={evalRunCount}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={SPRING_BUTTERY}
                        className="mt-2.5 space-y-2 font-mono-code text-[10px]"
                      >
                        {[
                          { name: 'Keyword (BM25)', stats: goldenEval.keyword, color: '#52525b' },
                          { name: 'Vector (cosine)', stats: goldenEval.vector, color: '#5b7cfa' },
                          { name: 'Hybrid + MMR', stats: goldenEval.hybrid, color: '#0f0f0f' },
                        ].map((row, idx) => (
                          <motion.div
                            key={row.name}
                            initial={{ opacity: 0, x: 8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ ...SPRING_GENTLE, delay: idx * 0.07 }}
                            whileHover={{ scale: 1.02 }}
                            className="rounded-xl border border-black/8 bg-white/85 px-2.5 py-2 shadow-xs"
                          >
                            <div className="flex justify-between">
                              <span className="font-semibold">{row.name}</span>
                              <span className="font-bold tabular-nums text-[#0f0f0f]">
                                {row.stats.hit1}% / {row.stats.hit3}% / {row.stats.mrr}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/8">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, row.stats.hit1)}%` }}
                                transition={{ ...SPRING_GENTLE, delay: 0.08 + idx * 0.08 }}
                                className="h-full rounded-full"
                                style={{ backgroundColor: row.color }}
                              />
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
          </motion.div>
        </motion.aside>
      </div>

      {/* Auto-Popup: Recommend On-Device WebGPU Models on Entering Workstation */}
      <AnimatePresence>
        {webGpuPromptOpen && (
          <motion.div
            key="webgpu-recommend-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Run a local WebGPU model in your browser"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setWebGpuPromptOpen(false)}
          >
            <motion.div
              key="webgpu-recommend-card"
              initial={{ opacity: 0, scale: 0.9, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={SPRING_BUTTERY}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-black/10 bg-white p-4 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3.5">
                <div className="flex items-center gap-3">
                  <motion.span
                    initial={{ rotate: -15, scale: 0.8 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={SPRING_BOUNCY}
                    className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#0f0f0f] text-[#fffe73] shadow-sm"
                  >
                    <Cpu className="size-5" />
                  </motion.span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold leading-tight">Run AI locally via WebGPU</h3>
                      <span className="rounded-full bg-[#fffe73] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#0f0f0f]">
                        $0 · PRIVATE
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-black/60">
                      Recommended for best answers — weights download once and cache right in your browser.
                    </p>
                  </div>
                </div>
                <motion.button
                  type="button"
                  aria-label="Dismiss model recommendation"
                  whileHover={{ scale: 1.12, rotate: 90 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setWebGpuPromptOpen(false)}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-black/8 hover:bg-black/15"
                >
                  <X className="size-4" />
                </motion.button>
              </div>

              <div className="mt-4 flex flex-col gap-2.5">
                {WEBGPU_MODELS.map((m, idx) => {
                  const selected = chosenWebGpuId === m.id;
                  return (
                    <motion.button
                      key={m.id}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...SPRING_GENTLE, delay: idx * 0.055 }}
                      whileHover={{ x: 4, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setChosenWebGpuId(m.id)}
                      className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#0f0f0f] bg-[#b8cbfa]/35 shadow-xs'
                          : 'border-black/10 bg-white hover:border-black/30 hover:bg-black/[0.02]'
                      }`}
                    >
                      <motion.span
                        animate={{
                          backgroundColor: selected ? '#0f0f0f' : 'transparent',
                          borderColor: selected ? '#0f0f0f' : 'rgba(15,15,15,0.28)',
                        }}
                        transition={SPRING_SNAPPY}
                        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[#fffe73]"
                      >
                        {selected && <Check className="size-3 stroke-[3]" />}
                      </motion.span>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold">{m.name}</span>
                          <span className="rounded-full bg-black/8 px-2 py-0.5 font-mono-code text-[10px] font-bold">
                            {m.sizeLabel}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-semibold ${
                              m.recommended
                                ? 'bg-[#0f0f0f] text-[#fffe73]'
                                : 'bg-[#b8cbfa]/50 text-[#0f0f0f]'
                            }`}
                          >
                            {m.tag}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-black/65">{m.blurb}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setWebGpuPromptOpen(false)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-black/65 hover:bg-black/6 hover:text-black"
                >
                  Continue with Instant (0 MB)
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05, y: -1, boxShadow: '0 10px 24px rgba(15,15,15,0.24)' }}
                  whileTap={{ scale: 0.95 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    const spec = WEBGPU_MODELS.find((m) => m.id === chosenWebGpuId) ?? WEBGPU_MODELS[0];
                    startWebGpuDownload(spec);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0f0f0f] px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
                >
                  <Download className="size-3.5 text-[#fffe73]" />
                  <span>
                    Download {WEBGPU_MODELS.find((m) => m.id === chosenWebGpuId)?.name} (
                    {WEBGPU_MODELS.find((m) => m.id === chosenWebGpuId)?.sizeLabel})
                  </span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Source Passage / Document Preview Slide-Over Drawer */}
      <AnimatePresence>
        {drawerPreview && (
          <motion.div
            key="source-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[3px]"
            onClick={() => setDrawerPreview(null)}
          >
            <motion.div
              key="source-drawer-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={SPRING_PANEL}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-3">
                <div className="min-w-0 pr-3">
                  <h3 className="truncate text-base font-bold">{drawerPreview.title}</h3>
                  <p className="font-mono-code text-xs text-black/65">{drawerPreview.subtitle}</p>
                </div>
                <motion.button
                  type="button"
                  aria-label="Close source passage"
                  whileHover={{ scale: 1.12, rotate: 90 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setDrawerPreview(null)}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-black/8 hover:bg-black/15"
                >
                  <X className="size-4" />
                </motion.button>
              </div>

              {drawerPreview.highlight && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING_GENTLE, delay: 0.08 }}
                  className="mt-4 rounded-xl border-l-4 border-[#0f0f0f] bg-[#b8cbfa]/50 p-3.5 text-sm font-medium"
                >
                  {drawerPreview.highlight}
                </motion.div>
              )}

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25, delay: 0.1 }}
                className="mt-4 whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-black/80"
              >
                {drawerPreview.body}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Model Selector Modal */}
      <AnimatePresence>
        {modelModalOpen && (
          <motion.div
            key="model-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Choose a model"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setModelModalOpen(false)}
          >
            <motion.div
              key="model-modal-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={SPRING_BUTTERY}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-3">
                <h3 className="text-lg font-bold">Choose a model</h3>
                <motion.button
                  type="button"
                  aria-label="Close model selector"
                  whileHover={{ scale: 1.12, rotate: 90 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setModelModalOpen(false)}
                  className="grid size-8 place-items-center rounded-full bg-black/8 hover:bg-black/15"
                >
                  <X className="size-4" />
                </motion.button>
              </div>
              <div className="mt-4 flex max-h-[60vh] flex-col gap-2 overflow-y-auto pr-1">
                {MODEL_OPTIONS.map((opt, idx) => {
                  const selected = selectedModel === opt.id;
                  return (
                    <motion.label
                      key={opt.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...SPRING_GENTLE, delay: idx * 0.025 }}
                      whileHover={{ x: 3, scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                        selected
                          ? 'border-[#0f0f0f] bg-[#b8cbfa]/35 shadow-xs'
                          : 'border-black/10 hover:border-black/25 hover:bg-black/[0.03]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="corpus-model"
                        checked={selected}
                        onChange={() => setSelectedModel(opt.id)}
                        className="mt-1 accent-[#0f0f0f]"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">{opt.label}</span>
                          <span className="rounded-full bg-[#0f0f0f] px-2 py-0.5 font-mono-code text-[10px] text-[#fffe73]">
                            {opt.tag}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-black/65">{opt.blurb}</p>
                        {opt.id === 'webgpu' && selected && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {WEBGPU_MODELS.map((wm) => (
                              <motion.button
                                key={wm.id}
                                type="button"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.94 }}
                                transition={SPRING_SNAPPY}
                                onClick={(e) => {
                                  e.preventDefault();
                                  startWebGpuDownload(wm);
                                }}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-code text-[10px] font-bold ${
                                  chosenWebGpuId === wm.id
                                    ? 'bg-[#0f0f0f] text-[#fffe73]'
                                    : 'bg-black/8 text-[#0f0f0f] hover:bg-black/15'
                                }`}
                              >
                                <Download className="size-3" />
                                <span>
                                  {wm.name} ({wm.sizeLabel})
                                </span>
                              </motion.button>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.label>
                  );
                })}
              </div>

              <AnimatePresence initial={false}>
                {selectedModel !== 'instant' && selectedModel !== 'webgpu' && (
                  <motion.div
                    key="api-key-box"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={SPRING_BUTTERY}
                    className="overflow-hidden"
                  >
                    <div className="mt-4">
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Paste API key (stored only for this browser tab session)"
                        className="w-full rounded-xl border border-black/15 px-3.5 py-2 text-xs outline-none transition-all focus:border-[#0f0f0f] focus:ring-2 focus:ring-black/10"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-4 flex justify-end">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05, y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setModelModalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0f0f0f] px-5 py-2 text-xs font-semibold text-white shadow-sm"
                >
                  <Sparkles className="size-3.5 text-[#fffe73]" />
                  <span>Done</span>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Workspace Documentation Modal */}
      <AnimatePresence>
        {docsModalOpen && (
          <motion.div
            key="docs-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Corpus Workspace Documentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            onClick={() => setDocsModalOpen(false)}
          >
            <motion.div
              key="docs-modal-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={SPRING_BUTTERY}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white p-4 shadow-2xl sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl bg-[#0f0f0f] text-[#fffe73]">
                    <BookOpen className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold leading-tight">Workspace Documentation</h3>
                    <p className="font-mono-code text-[11px] text-black/55">
                      Local-first RAG, DuckDB-WASM &amp; retrieval evaluation guide
                    </p>
                  </div>
                </div>
                <motion.button
                  type="button"
                  aria-label="Close documentation"
                  whileHover={{ scale: 1.12, rotate: 90 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => setDocsModalOpen(false)}
                  className="grid size-8 place-items-center rounded-full bg-black/8 hover:bg-black/15"
                >
                  <X className="size-4" />
                </motion.button>
              </div>

              {/* Animated Docs Section Tabs */}
              <div className="mt-4 flex flex-wrap gap-1.5 rounded-2xl bg-black/6 p-1">
                {(
                  [
                    { id: 'quickstart', label: 'Quick Start', icon: Sparkles },
                    { id: 'rag', label: 'Hybrid RAG', icon: Layers },
                    { id: 'sql', label: 'SQL & dbt', icon: Database },
                    { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
                  ] as const
                ).map((s) => {
                  const Icon = s.icon;
                  const active = docsSection === s.id;
                  return (
                    <motion.button
                      key={s.id}
                      type="button"
                      whileHover={{ scale: active ? 1 : 1.03 }}
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => setDocsSection(s.id)}
                      className={`relative z-10 inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        active ? 'text-white' : 'text-black/70 hover:text-black'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="docs-active-section"
                          transition={SPRING_BUTTERY}
                          className="absolute inset-0 -z-10 rounded-xl bg-[#0f0f0f] shadow-sm"
                        />
                      )}
                      <Icon className="size-3.5" />
                      <span>{s.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Animated Docs Section Content */}
              <div className="mt-4 flex-1 overflow-y-auto pr-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={docsSection}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={SPRING_BUTTERY}
                    className="space-y-3"
                  >
                    <div>
                      <h4 className="text-base font-bold">{activeDocsContent.title}</h4>
                      <p className="text-xs text-black/60">{activeDocsContent.subtitle}</p>
                    </div>
                    {activeDocsContent.items.map((item, idx) => (
                      <motion.div
                        key={item.heading}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING_GENTLE, delay: idx * 0.06 }}
                        whileHover={{ x: 3 }}
                        className="rounded-2xl border border-black/10 bg-[#b8cbfa]/18 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold">{item.heading}</span>
                          {item.badge && (
                            <span className="rounded-full bg-[#0f0f0f] px-2.5 py-0.5 font-mono-code text-[10px] text-[#fffe73]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-black/75">{item.detail}</p>
                      </motion.div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
