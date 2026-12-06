import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FileQuestion,
  Minus,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type StudioTab = 'scorecard' | 'blueprint' | 'questions' | 'integrity';

interface CandidateRecord {
  id: string;
  name: string;
  role: string;
  submittedAt: string;
  duration: string;
  overall: number;
  outcome: 'Passed' | 'Below Threshold';
  integrityNote: string;
  integrityClean: boolean;
  domains: { name: string; score: number; threshold: number }[];
}

const CANDIDATES: CandidateRecord[] = [
  {
    id: 'aarav',
    name: 'Aarav Mehta',
    role: 'Senior Data Analyst',
    submittedAt: 'Today, 14:18',
    duration: '38m 12s',
    overall: 91,
    outcome: 'Passed',
    integrityNote: '0 policy flags',
    integrityClean: true,
    domains: [
      { name: 'Quantitative', score: 94, threshold: 75 },
      { name: 'Logical', score: 89, threshold: 70 },
      { name: 'Arithmetic', score: 92, threshold: 75 },
      { name: 'Behavioral', score: 88, threshold: 65 },
    ],
  },
  {
    id: 'elena',
    name: 'Elena Rostova',
    role: 'Product Operations Lead',
    submittedAt: 'Today, 11:42',
    duration: '44m 05s',
    overall: 84,
    outcome: 'Passed',
    integrityNote: '0 policy flags',
    integrityClean: true,
    domains: [
      { name: 'Quantitative', score: 80, threshold: 75 },
      { name: 'Logical', score: 86, threshold: 70 },
      { name: 'Arithmetic', score: 82, threshold: 75 },
      { name: 'Behavioral', score: 90, threshold: 65 },
    ],
  },
  {
    id: 'marcus',
    name: 'Marcus Vance',
    role: 'Business Systems Analyst',
    submittedAt: 'Yesterday, 17:09',
    duration: '51m 40s',
    overall: 68,
    outcome: 'Below Threshold',
    integrityNote: '2 tab switches logged',
    integrityClean: false,
    domains: [
      { name: 'Quantitative', score: 62, threshold: 75 },
      { name: 'Logical', score: 74, threshold: 70 },
      { name: 'Arithmetic', score: 66, threshold: 75 },
      { name: 'Behavioral', score: 71, threshold: 65 },
    ],
  },
];

interface BlueprintDomain {
  id: string;
  name: string;
  count: number;
  minsPerQ: number;
}

const INITIAL_BLUEPRINT: BlueprintDomain[] = [
  { id: 'quant', name: 'Quantitative', count: 12, minsPerQ: 1.5 },
  { id: 'logical', name: 'Logical', count: 10, minsPerQ: 1.5 },
  { id: 'arith', name: 'Arithmetic', count: 10, minsPerQ: 1.0 },
  { id: 'behav', name: 'Behavioral', count: 8, minsPerQ: 1.0 },
];

const QUESTION_BANK = [
  {
    id: 'Q-204',
    domain: 'Quantitative',
    difficulty: 'Hard',
    prompt: 'A cohort retains 82% in Month 1 and decays 12% monthly thereafter. Estimate Month 4 retention.',
    answer: '55.9%',
  },
  {
    id: 'Q-118',
    domain: 'Logical',
    difficulty: 'Medium',
    prompt: 'If deployment B precedes C only when A fails QA, which sequence violates the release constraint?',
    answer: 'B -> C -> A (with A passing)',
  },
  {
    id: 'Q-089',
    domain: 'Arithmetic',
    difficulty: 'Easy',
    prompt: 'Unit cost drops from $48 to $40.80 at volume tier 3. Calculate the percentage reduction.',
    answer: '15.0%',
  },
  {
    id: 'Q-312',
    domain: 'Behavioral',
    difficulty: 'Medium',
    prompt: 'Two stakeholders request conflicting schema changes 48 hours before launch. Select the first step.',
    answer: 'Quantify SLA impact and align on scope',
  },
];

const INTEGRITY_EVENTS = [
  { time: '00:00', event: 'Tokenized session verified', status: 'Verified', clean: true },
  { time: '00:08', event: 'Fullscreen lock engaged', status: 'Active', clean: true },
  { time: '14:22', event: 'Window focus lost (tab switch 1 of 3)', status: 'Warned', clean: false },
  { time: '27:49', event: 'Clipboard paste shortcut intercepted', status: 'Blocked', clean: false },
  { time: '38:12', event: 'Assessment submitted and auto-graded', status: 'Finalized', clean: true },
];

const NAV_TABS: { id: StudioTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'scorecard', label: 'Candidate scorecard', icon: BarChart3 },
  { id: 'blueprint', label: 'Test blueprint', icon: SlidersHorizontal },
  { id: 'questions', label: 'Question bank', icon: FileQuestion },
  { id: 'integrity', label: 'Integrity log', icon: ShieldCheck },
];

/**
 * Full-width interactive Meritex workspace console displayed in the hero.
 */
export function HeroStudio() {
  const [activeTab, setActiveTab] = useState<StudioTab>('scorecard');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(CANDIDATES[0].id);
  const [blueprint, setBlueprint] = useState<BlueprintDomain[]>(INITIAL_BLUEPRINT);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');

  const selectedCandidate =
    CANDIDATES.find((c) => c.id === selectedCandidateId) ?? CANDIDATES[0];

  const totalQuestions = blueprint.reduce((sum, item) => sum + item.count, 0);
  const estimatedMinutes = Math.round(
    blueprint.reduce((sum, item) => sum + item.count * item.minsPerQ, 0)
  );

  const adjustCount = (id: string, delta: number) => {
    setBlueprint((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, count: Math.max(0, Math.min(30, item.count + delta)) }
          : item
      )
    );
  };

  const filteredQuestions =
    difficultyFilter === 'All'
      ? QUESTION_BANK
      : QUESTION_BANK.filter((q) => q.difficulty === difficultyFilter);

  return (
    <div
      id="workbench"
      className="w-full min-w-0 rounded-2xl border border-border bg-surface shadow-[0_24px_70px_-24px_rgba(16,27,23,0.14)] dark:shadow-[0_24px_70px_-24px_rgba(0,0,0,0.65)] overflow-hidden"
    >
      {/* Top Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-secondary/70 px-4 sm:px-6 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/25" />
          </div>
          <span className="text-xs font-mono text-muted-foreground truncate">
            meritex / q3-analyst-assessment
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground tabular-nums">
          <span className="hidden sm:inline">Pass bar 75%</span>
          <span className="inline-flex items-center gap-1.5 text-foreground font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            Interactive preview
          </span>
        </div>
      </div>

      {/* Studio Layout: Left Nav Rail + Main Instrument Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-[230px_1fr] min-w-0">
        {/* Left Navigation Rail */}
        <aside className="border-b lg:border-b-0 lg:border-r border-border bg-background/50 p-3 sm:p-4">
          <p className="hidden lg:block px-2.5 pb-2 text-xs font-medium text-muted-foreground">
            Workspace views
          </p>
          <div
            className="grid grid-cols-2 lg:grid-cols-1 gap-1"
            role="tablist"
            aria-label="Interactive Meritex workspace views"
          >
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-[13px] font-medium transition-colors cursor-pointer focus-ring min-h-[36px]',
                    active
                      ? 'bg-brand-primary/50 dark:bg-brand-primary/15 text-foreground dark:text-brand-primary border border-brand-dark/10 dark:border-brand-primary/25'
                      : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary/80 border border-transparent'
                  )}
                >
                  <tab.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block mt-6 pt-4 border-t border-border px-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Active cohort</span>
              <span className="font-mono tabular-nums text-foreground">24</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Pass threshold</span>
              <span className="font-mono tabular-nums text-foreground">75%</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Export ready</span>
              <span className="font-mono text-foreground">PDF · XLSX</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <div className="p-4 sm:p-6 min-w-0 bg-surface">
          {/* VIEW 1: CANDIDATE SCORECARD */}
          {activeTab === 'scorecard' && (
            <div className="grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-6 min-w-0">
              {/* Candidate Ledger */}
              <div className="min-w-0">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-border">
                  <span className="text-xs font-medium text-muted-foreground">
                    Select candidate to inspect
                  </span>
                  <span className="text-xs font-mono text-muted-foreground tabular-nums">
                    Score
                  </span>
                </div>
                <div className="divide-y divide-border">
                  {CANDIDATES.map((candidate) => {
                    const selected = candidate.id === selectedCandidate.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => setSelectedCandidateId(candidate.id)}
                        aria-pressed={selected}
                        className={cn(
                          'w-full flex items-center justify-between gap-3 px-3 py-3.5 text-left transition-colors cursor-pointer focus-ring rounded-lg my-0.5',
                          selected
                            ? 'bg-surface-secondary border border-border'
                            : 'hover:bg-surface-secondary/50 border border-transparent'
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-foreground truncate">
                              {candidate.name}
                            </span>
                            <span
                              className={cn(
                                'h-1.5 w-1.5 rounded-full shrink-0',
                                candidate.outcome === 'Passed' ? 'bg-success' : 'bg-warning'
                              )}
                              aria-hidden="true"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {candidate.role}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-semibold font-mono tabular-nums text-foreground block">
                            {candidate.overall}%
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {candidate.outcome}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calibration Breakdown Panel */}
              <div className="rounded-xl border border-border bg-background/60 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {selectedCandidate.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {selectedCandidate.submittedAt} · {selectedCandidate.duration}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-md px-2 py-0.5 text-xs font-medium border',
                        selectedCandidate.outcome === 'Passed'
                          ? 'status-passed'
                          : 'status-pending'
                      )}
                    >
                      {selectedCandidate.outcome}
                    </span>
                  </div>

                  {/* Domain Bars with Threshold Ticks */}
                  <div className="mt-4 space-y-3.5">
                    {selectedCandidate.domains.map((domain) => {
                      const meetsThreshold = domain.score >= domain.threshold;
                      return (
                        <div key={domain.name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">{domain.name}</span>
                            <span className="font-mono tabular-nums text-muted-foreground">
                              <strong className="text-foreground font-semibold">
                                {domain.score}%
                              </strong>{' '}
                              / {domain.threshold}% min
                            </span>
                          </div>
                          <div className="relative h-2 w-full rounded-full bg-surface-secondary overflow-visible">
                            <div
                              className={cn(
                                'h-full rounded-full transition-[width] duration-300',
                                meetsThreshold
                                  ? 'bg-brand-dark dark:bg-brand-primary'
                                  : 'bg-warning'
                              )}
                              style={{ width: `${domain.score}%` }}
                            />
                            {/* Calibration threshold tick */}
                            <div
                              aria-hidden="true"
                              title={`Minimum threshold ${domain.threshold}%`}
                              className="absolute -top-0.5 h-3 w-[2px] bg-foreground/45"
                              style={{ left: `${domain.threshold}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">Integrity check</span>
                  <span
                    className={cn(
                      'font-mono font-medium',
                      selectedCandidate.integrityClean ? 'text-success' : 'text-warning'
                    )}
                  >
                    {selectedCandidate.integrityNote}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: INTERACTIVE TEST BLUEPRINT */}
          {activeTab === 'blueprint' && (
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Configure domain question mix
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Adjust question counts to calibrate duration and domain balance
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-foreground">
                    <strong>{totalQuestions}</strong> questions
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    ~{estimatedMinutes} min
                  </span>
                </div>
              </div>

              <div className="divide-y divide-border">
                {blueprint.map((domain) => (
                  <div
                    key={domain.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{domain.name}</p>
                      <p className="text-xs text-muted-foreground font-mono tabular-nums">
                        {Math.round(domain.count * domain.minsPerQ)} min estimated
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-md"
                        onClick={() => adjustCount(domain.id, -1)}
                        aria-label={`Decrease ${domain.name} questions`}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <span className="w-8 text-center text-sm font-mono font-semibold tabular-nums text-foreground">
                        {domain.count}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-md"
                        onClick={() => adjustCount(domain.id, 1)}
                        aria-label={`Increase ${domain.name} questions`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: QUESTION BANK */}
          {activeTab === 'questions' && (
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                <p className="text-sm font-semibold text-foreground">Curated item bank</p>
                <div className="flex items-center gap-1.5" role="group" aria-label="Filter by difficulty">
                  {(['All', 'Easy', 'Medium', 'Hard'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficultyFilter(level)}
                      aria-pressed={difficultyFilter === level}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer focus-ring',
                        difficultyFilter === level
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-muted-foreground border-border hover:text-foreground'
                      )}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-border">
                {filteredQuestions.map((item) => (
                  <div key={item.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-muted-foreground">{item.id}</span>
                        <span className="text-foreground font-medium">{item.domain}</span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">
                        {item.difficulty}
                      </span>
                    </div>
                    <p className="text-sm text-foreground leading-snug">{item.prompt}</p>
                    <p className="text-xs font-mono text-success">Key: {item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 4: INTEGRITY LOG */}
          {activeTab === 'integrity' && (
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Session integrity audit trail
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Real-time browser event telemetry recorded without desktop plugins
                  </p>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  Max switches: 3
                </span>
              </div>

              <div className="divide-y divide-border">
                {INTEGRITY_EVENTS.map((row) => (
                  <div
                    key={row.time}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                        {row.time}
                      </span>
                      <span className="text-sm text-foreground truncate">{row.event}</span>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-medium',
                        row.clean ? 'text-success' : 'text-warning'
                      )}
                    >
                      {row.clean && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
