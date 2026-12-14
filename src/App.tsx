import React, { useLayoutEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { BottomDockAndNotice } from './components/BottomDockAndNotice';
import { EditorialGridOverlay, RevealBlock, runCircularViewTransition } from './components/EditorialGrid';
import { AppMode, Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ScrollChatStory } from './components/ScrollChatStory';
import {
  AskMoreSection,
  BuiltWithPrivacySection,
  ExpectationsAccordion,
  FooterSection,
  MentorRouterSection,
  MetricsGrid,
  ModelsAndGuarantee,
  PersonaGrid,
  PipelineTimeline,
  PreparationSection,
  SampleLaunchSection,
} from './components/Sections';
import { WorkspaceMode } from './components/WorkspaceMode';

export function App() {
  const [mode, setMode] = useState<AppMode>('read');
  const [loadSamplesOnOpen, setLoadSamplesOnOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const savedScrollY = useRef<number | null>(null);
  const pendingScrollId = useRef<string | null>(null);

  const switchMode = (
    nextMode: AppMode,
    origin?: { x: number; y: number },
    scrollTargetId?: string,
    withSamples = false
  ) => {
    if (nextMode === mode && !withSamples) return;
    pendingScrollId.current = scrollTargetId ?? null;
    if (mode === 'read') {
      savedScrollY.current = window.scrollY;
    }
    if (nextMode === 'workspace') {
      setLoadSamplesOnOpen(withSamples);
    }
    runCircularViewTransition(() => {
      setMode(nextMode);
    }, origin);
  };

  useLayoutEffect(() => {
    if (mode !== 'read') return;
    const target = pendingScrollId.current && document.getElementById(pendingScrollId.current);
    if (target) {
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    } else if (savedScrollY.current !== null) {
      window.scrollTo({ top: savedScrollY.current, behavior: 'instant' as ScrollBehavior });
    }
  }, [mode]);

  const openWorkspace = (origin?: { x: number; y: number }, withSamples = false) => {
    switchMode('workspace', origin, undefined, withSamples);
  };

  return (
    <MotionConfig reducedMotion="user">
      {mode === 'read' ? (
        <div className="relative isolate flex min-h-dvh flex-col overflow-clip text-[var(--foreground)]">
          <EditorialGridOverlay />
          <Header
            mode={mode}
            onModeChange={(m, o, id) => switchMode(m, o, id)}
            onLoadSamples={(o) => openWorkspace(o, true)}
            onOpenWalkthrough={() => setTourOpen(true)}
          />
          <main className="flex flex-1 flex-col gap-16 md:gap-24">
            <HeroSection
              onTrySamples={(o) => openWorkspace(o, true)}
              onUseOwnFiles={(o) => openWorkspace(o, false)}
              onAskOrb={(o) => openWorkspace(o, true)}
              tourOpen={tourOpen}
              onCloseTour={() => setTourOpen(false)}
            />

            <PersonaGrid onAsk={(o) => openWorkspace(o, true)} />

            <RevealBlock>
              <ScrollChatStory
                id="workflow-story"
                question="What can I actually do with Corpus?"
                buttonLabel="Open Corpus Chat"
                onAsk={(o) => openWorkspace(o, true)}
                messages={[
                  {
                    role: 'assistant',
                    text: 'Drop in PDFs, Markdown specs, CSVs, or Parquet files. I read every document page-by-page and load your tables into DuckDB right inside your browser.',
                  },
                  {
                    role: 'user',
                    text: 'If I ask about a 40-page report, how do I know you are not hallucinating?',
                  },
                  {
                    role: 'assistant',
                    text: 'Every claim I write includes clickable sentence citations pointing straight to the exact page and passage it came from, so you can verify every number in one click.',
                  },
                  {
                    role: 'user',
                    text: 'Can you compare two versions of a spec or run SQL on my CSVs?',
                  },
                  {
                    role: 'assistant',
                    text: 'Yes. For comparisons, I pull balanced evidence from both documents side by side. For CSV, Parquet, or JSON tables, I write and run real DuckDB SQL in under 50 ms.',
                  },
                  {
                    role: 'user',
                    text: 'Do my private files get uploaded to a cloud server?',
                  },
                  {
                    role: 'assistant',
                    text: 'Never. Parsing, embeddings, SQL queries, and even Gemma 4 on WebGPU run 100% locally in your browser tab — zero server uploads.',
                  },
                ]}
              />
            </RevealBlock>

            <ExpectationsAccordion />
            <MetricsGrid />

            <PipelineTimeline />

            <PreparationSection onAsk={(o) => openWorkspace(o, true)} />
            <ModelsAndGuarantee
              onTrySamples={(o) => openWorkspace(o, true)}
              onAsk={(o) => openWorkspace(o, true)}
            />

            <RevealBlock>
              <MentorRouterSection onAsk={(o) => openWorkspace(o, true)} />
            </RevealBlock>

            <SampleLaunchSection
              onTrySamples={(o) => openWorkspace(o, true)}
              onUseOwnFiles={(o) => openWorkspace(o, false)}
              onAsk={(o) => openWorkspace(o, true)}
            />

            <AskMoreSection onAsk={(o) => openWorkspace(o, true)} />
            <BuiltWithPrivacySection onTrySamples={(o) => openWorkspace(o, true)} />

            <RevealBlock>
              <FooterSection onAsk={(o) => openWorkspace(o, true)} />
            </RevealBlock>
          </main>

          <BottomDockAndNotice mode={mode} onAsk={(o) => openWorkspace(o, true)} />
        </div>
      ) : (
        <WorkspaceMode
          initialLoadSamples={loadSamplesOnOpen}
          onExit={(o) => switchMode('read', o)}
        />
      )}
    </MotionConfig>
  );
}

export default App;
