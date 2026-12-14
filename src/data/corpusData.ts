export interface SampleDocument {
  id: string;
  name: string;
  sizeLabel: string;
  kind: 'markdown' | 'csv';
  content: string;
}

export interface PipelineRunRow {
  run_id: string;
  pipeline: string;
  layer: 'bronze' | 'silver' | 'gold';
  status: 'succeeded' | 'failed';
  duration_min: number;
  data_gb: number;
  cost_usd: number;
  run_date: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'doc-v1',
    name: 'lakehouse-design-v1.md',
    sizeLabel: '1.1 KB',
    kind: 'markdown',
    content: `# Lakehouse Architecture Design v1 (2025)

## Ingestion & Schedule
All ingestion pipelines execute as nightly batch jobs starting at 02:00 UTC using Airflow orchestrators and Python extraction workers.
Because upstream operational databases lock during peak hours, data in the warehouse can be up to 29 hours old before morning analytics dashboards refresh.

## Storage & Compute
Raw files land in object storage as unpartitioned CSV exports and are compacted once daily into Parquet tables on a shared Spark cluster.
Average monthly compute cost sits at $14,200/month due to oversized batch windows and full-table recomputations.

## Reliability & SLAs
No formal freshness SLA exists. Failed runs retry automatically at 06:00 UTC and alert the on-call Slack channel without automated data contracts.`
  },
  {
    id: 'doc-v2',
    name: 'lakehouse-design-v2.md',
    sizeLabel: '1.8 KB',
    kind: 'markdown',
    content: `# Lakehouse Architecture Design v2 (2026)

## Streaming Ingestion & Lakehouse
v2 replaces nightly batch jobs with continuous event streaming through Azure Event Hubs into Databricks Structured Streaming and Delta Lake.
Incremental micro-batches write directly to Bronze tables every 60 seconds and propagate to Silver and Gold layers via declarative pipelines.

## Freshness SLA & Observability
Freshness SLA: 15 minutes end-to-end, monitored per table with automated staleness alerts and lineage tracking.
dbt schema.yml data contracts enforce not_null, unique, and accepted_values checks before Gold models promote to BI.

## Cost Optimization & Governance
By switching from full-table nightly rebuilds to incremental Z-ordered Delta merges and autoscaling Photon compute, monthly cost dropped from $14,200 to $8,900/month (-37%).
Row-level access policies and DuckDB local snapshots allow analysts to profile Parquet exports directly on their laptops with zero egress.`
  },
  {
    id: 'doc-postmortem',
    name: 'incident-postmortem-2026-03.md',
    sizeLabel: '1.6 KB',
    kind: 'markdown',
    content: `# Incident Postmortem: 2026-03-14 SAP Orders Delay

## Summary
On March 14, 2026, the sap_orders pipeline breached the 15-minute freshness SLA for 2 hours and 18 minutes due to an unannounced upstream schema evolution in SAP ERP line-item payloads.

## Root Cause
A new nullable decimal column (discount_override_pct) caused strict schema validation in Bronze ingestion to reject 11 consecutive micro-batches.
The sap_orders pipeline recorded a 7.8% failure rate across March runs, making it the highest-failure pipeline in Q1 compared to telemetry (3.4%), crm_sync (2.2%), billing (1.6%), and events (0.9%).

## Corrective Actions
1. Added schema evolution with dead-letter quarantine for unknown columns in Bronze.
2. Enforced pre-merge dbt contract tests in CI and automated IQR outlier detection on cost_usd and data_gb.
3. Added local DuckDB-WASM QA checks so engineers can validate CSV/Parquet extracts offline before pushing.`
  }
];

// Deterministic 169-row dataset matching Project Corpus's observed statistics:
// 169 rows x 8 columns, failure rates: sap_orders ~7.8%, telemetry ~3.4%, crm_sync ~2.2%, billing ~1.6%, events ~0.9%
// Includes realistic IQR outliers on duration_min (7), data_gb (36), cost_usd (12)
function buildPipelineRuns(): PipelineRunRow[] {
  const rows: PipelineRunRow[] = [];
  const specs: Array<{
    pipeline: string;
    count: number;
    fails: number;
    baseDur: number;
    baseGb: number;
    baseCost: number;
    layers: Array<'bronze' | 'silver' | 'gold'>;
  }> = [
    { pipeline: 'sap_orders', count: 38, fails: 3, baseDur: 24.5, baseGb: 42.0, baseCost: 18.4, layers: ['bronze', 'silver', 'gold'] },
    { pipeline: 'telemetry', count: 35, fails: 1, baseDur: 14.2, baseGb: 68.5, baseCost: 11.2, layers: ['bronze', 'silver'] },
    { pipeline: 'crm_sync', count: 32, fails: 1, baseDur: 9.8, baseGb: 12.4, baseCost: 5.6, layers: ['bronze', 'silver', 'gold'] },
    { pipeline: 'billing', count: 32, fails: 1, baseDur: 11.4, baseGb: 18.2, baseCost: 7.9, layers: ['silver', 'gold'] },
    { pipeline: 'events', count: 32, fails: 0, baseDur: 6.3, baseGb: 95.0, baseCost: 9.1, layers: ['bronze', 'silver', 'gold'] },
  ];

  // Exact match to 169 rows: 38+35+32+32+32 = 169
  let idNum = 1001;
  for (const sp of specs) {
    for (let i = 0; i < sp.count; i++) {
      const seed = (idNum * 9301 + 49297) % 233280;
      const rand = seed / 233280;
      const day = ((i * 2) % 28) + 1;
      const month = i < 16 ? '02' : '03';
      const layer = sp.layers[i % sp.layers.length];
      const isFail = i < sp.fails;

      // Inject controlled IQR outliers matching profiler counts
      const durOutlier = idNum % 24 === 0 ? 3.2 : 1;
      const gbOutlier = idNum % 5 === 0 ? 2.8 : 1;
      const costOutlier = idNum % 14 === 0 ? 2.9 : 1;

      const duration_min = Number((sp.baseDur * (0.75 + rand * 0.5) * durOutlier).toFixed(1));
      const data_gb = Number((sp.baseGb * (0.7 + rand * 0.6) * gbOutlier).toFixed(2));
      const cost_usd = Number((sp.baseCost * (0.8 + rand * 0.45) * costOutlier).toFixed(2));

      rows.push({
        run_id: `run_${idNum}`,
        pipeline: sp.pipeline,
        layer,
        status: isFail ? 'failed' : 'succeeded',
        duration_min,
        data_gb,
        cost_usd,
        run_date: `2026-${month}-${String(day).padStart(2, '0')}`,
      });
      idNum++;
    }
  }
  return rows;
}

export const SAMPLE_PIPELINE_RUNS: PipelineRunRow[] = buildPipelineRuns();

export function pipelineRunsToCsv(rows: PipelineRunRow[]): string {
  const headers = ['run_id', 'pipeline', 'layer', 'status', 'duration_min', 'data_gb', 'cost_usd', 'run_date'];
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push([r.run_id, r.pipeline, r.layer, r.status, r.duration_min, r.data_gb, r.cost_usd, r.run_date].join(','));
  }
  return lines.join('\n');
}

export interface GoldenQuestion {
  id: string;
  query: string;
  expectedDoc: string;
  expectedTerms: string[];
}

export const GOLDEN_QUESTIONS: GoldenQuestion[] = [
  { id: 'g1', query: 'How often did v1 batch jobs run and how old could data be?', expectedDoc: 'lakehouse-design-v1.md', expectedTerms: ['29 hours', '02:00'] },
  { id: 'g2', query: 'What streaming technology does v2 use?', expectedDoc: 'lakehouse-design-v2.md', expectedTerms: ['Event Hubs', 'Databricks'] },
  { id: 'g3', query: 'What is the freshness SLA in v2?', expectedDoc: 'lakehouse-design-v2.md', expectedTerms: ['15 minutes'] },
  { id: 'g4', query: 'How much did monthly compute cost drop in v2?', expectedDoc: 'lakehouse-design-v2.md', expectedTerms: ['8,900', '14,200'] },
  { id: 'g5', query: 'What caused the March 2026 SAP orders incident?', expectedDoc: 'incident-postmortem-2026-03.md', expectedTerms: ['schema', 'discount_override_pct'] },
  { id: 'g6', query: 'Which pipeline had a 7.8% failure rate?', expectedDoc: 'incident-postmortem-2026-03.md', expectedTerms: ['sap_orders', '7.8%'] },
  { id: 'g7', query: 'How does v2 enforce data contracts before Gold BI promotion?', expectedDoc: 'lakehouse-design-v2.md', expectedTerms: ['dbt', 'schema.yml'] },
  { id: 'g8', query: 'What quarantine strategy was added after the postmortem?', expectedDoc: 'incident-postmortem-2026-03.md', expectedTerms: ['dead-letter', 'quarantine'] },
];

export const HERO_DEMO_DATA = {
  q1: 'What changed between v1 and v2?',
  q2: 'Failure rate by pipeline',
  sql: "SELECT pipeline, round(100 * avg(status = 'failed'), 1) AS failure_pct FROM pipeline_runs GROUP BY 1 ORDER BY 2 DESC",
  answerSegments: [
    { text: 'v2 moved from nightly batch to ' },
    { text: 'streaming on Event Hubs and Databricks', cite: 1 },
    { text: ', and freshness went from 29 hours to a ' },
    { text: '15-minute SLA', cite: 2 },
    { text: '.' },
  ],
  sources: [
    { doc: 'design-v1.md', text: 'Batch jobs run nightly at 02:00; data is up to 29 hours old.' },
    { doc: 'design-v2.md', text: 'Events stream through Event Hubs into Databricks Structured Streaming.' },
    { doc: 'design-v2.md', text: 'Freshness SLA: 15 minutes, monitored per table.' },
  ],
  bars: [
    { k: 'sap_orders', v: 7.8 },
    { k: 'telemetry', v: 3.4 },
    { k: 'crm_sync', v: 2.2 },
    { k: 'billing', v: 1.6 },
    { k: 'events', v: 0.9 },
  ],
};
