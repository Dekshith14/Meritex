import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { FileSpreadsheet, FileText, Lock, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PolicyToggle {
  id: 'fullscreen' | 'tabCap' | 'clipboard' | 'resize';
  label: string;
  description: string;
  defaultEnabled: boolean;
}

const POLICY_TOGGLES: PolicyToggle[] = [
  {
    id: 'fullscreen',
    label: 'Fullscreen enforcement',
    description: 'Prompt candidates to stay in fullscreen while active',
    defaultEnabled: true,
  },
  {
    id: 'tabCap',
    label: 'Tab-switch warning cap (3 max)',
    description: 'Warn on focus loss and auto-submit after limit',
    defaultEnabled: true,
  },
  {
    id: 'clipboard',
    label: 'Clipboard & right-click lock',
    description: 'Disable copy, paste, and context menus inside questions',
    defaultEnabled: true,
  },
  {
    id: 'resize',
    label: 'Window resize monitor',
    description: 'Record split-screen or overlay window changes',
    defaultEnabled: false,
  },
];

const DOMAIN_SPLITS = [
  { label: 'Quantitative', easy: 25, medium: 45, hard: 30 },
  { label: 'Logical', easy: 30, medium: 45, hard: 25 },
  { label: 'Arithmetic', easy: 40, medium: 40, hard: 20 },
];

/**
 * Architectural hairline capability ledger and interactive browser-integrity band.
 */
export function ArchitecturalSections() {
  const [policies, setPolicies] = useState<Record<PolicyToggle['id'], boolean>>({
    fullscreen: true,
    tabCap: true,
    clipboard: true,
    resize: false,
  });

  const enabledCount = Object.values(policies).filter(Boolean).length;
  const profileLabel =
    enabledCount === 0
      ? 'Open Assessment'
      : enabledCount <= 2
        ? 'Standard Safeguards'
        : enabledCount === 3
          ? 'Elevated Integrity'
          : 'Strict Proctored';

  const togglePolicy = (id: PolicyToggle['id'], checked: boolean) => {
    setPolicies((prev) => ({ ...prev, [id]: checked }));
  };

  return (
    <>
      {/* Architectural 3-Column Capability Ledger */}
      <section id="question-bank" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 lg:gap-12 items-end mb-14">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-3">
                Assessment architecture
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-foreground leading-[1.12]">
                Designed like a measurement instrument, not a generic quiz form
              </h2>
            </div>
            <p className="text-base text-muted-foreground leading-relaxed lg:pb-1">
              Every assessment balances domain mix, explicit passing bars, and audit-grade outputs
              so hiring teams compare candidates on consistent signal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-y border-border divide-y md:divide-y-0 md:divide-x divide-border">
            {/* Column 01: Domain Difficulty Mix */}
            <div className="py-8 md:pr-8 lg:pr-10 flex flex-col justify-between gap-8 min-w-0">
              <div>
                <span className="text-xs font-mono text-muted-foreground tabular-nums">01</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground tracking-tight">
                  Structured domain banks
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Combine Behavioral, Arithmetic, Logical, Quantitative, or custom domains with
                  explicit Easy, Medium, and Hard counts.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {DOMAIN_SPLITS.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{row.label}</span>
                      <span className="font-mono tabular-nums text-muted-foreground">
                        {row.easy}/{row.medium}/{row.hard}
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-secondary gap-0.5">
                      <div
                        className="bg-brand-primary dark:bg-brand-primary/80"
                        style={{ width: `${row.easy}%` }}
                        title={`Easy ${row.easy}%`}
                      />
                      <div
                        className="bg-foreground/30 dark:bg-foreground/35"
                        style={{ width: `${row.medium}%` }}
                        title={`Medium ${row.medium}%`}
                      />
                      <div
                        className="bg-brand-dark dark:bg-brand-primary/35"
                        style={{ width: `${row.hard}%` }}
                        title={`Hard ${row.hard}%`}
                      />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] font-mono text-muted-foreground pt-1">
                  Easy · Medium · Hard allocation (%)
                </p>
              </div>
            </div>

            {/* Column 02: Calibrated Thresholds */}
            <div className="py-8 md:px-8 lg:px-10 flex flex-col justify-between gap-8 min-w-0">
              <div>
                <span className="text-xs font-mono text-muted-foreground tabular-nums">02</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground tracking-tight">
                  Dual-level passing bars
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Enforce an overall cohort score alongside minimum per-domain thresholds so weak
                  fundamentals never hide behind averages.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Cohort distribution</span>
                  <span className="font-mono tabular-nums font-medium text-foreground">
                    75% cutoff
                  </span>
                </div>
                <svg
                  viewBox="0 0 260 76"
                  className="w-full h-16 overflow-visible"
                  role="img"
                  aria-label="Candidate score distribution curve with 75 percent pass threshold"
                >
                  <line
                    x1="0"
                    y1="68"
                    x2="260"
                    y2="68"
                    className="stroke-border"
                    strokeWidth="1"
                  />
                  <path
                    d="M 4 68 C 44 68, 72 48, 108 32 C 138 18, 162 10, 186 22 C 212 35, 232 62, 256 68"
                    fill="none"
                    className="stroke-foreground/65"
                    strokeWidth="2"
                  />
                  <path
                    d="M 172 68 L 172 17 C 178 16, 182 19, 186 22 C 212 35, 232 62, 256 68 Z"
                    className="fill-brand-primary/65 dark:fill-brand-primary/30"
                  />
                  <line
                    x1="172"
                    y1="6"
                    x2="172"
                    y2="68"
                    className="stroke-foreground"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                </svg>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground tabular-nums">
                  <span>0%</span>
                  <span className="text-foreground font-medium">Domain floor 60%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            {/* Column 03: Exportable Audit Deliverables */}
            <div className="py-8 md:pl-8 lg:pl-10 flex flex-col justify-between gap-8 min-w-0">
              <div>
                <span className="text-xs font-mono text-muted-foreground tabular-nums">03</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground tracking-tight">
                  Exportable audit records
                </h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  Review question-by-question responses instantly and export formatted PDF
                  scorecards or Excel workbooks for hiring panels.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        candidate_scorecard.pdf
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        Domain breakdown + item audit
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-foreground shrink-0">PDF</span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileSpreadsheet className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        cohort_results_q3.xlsx
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        All submissions + violation counts
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-foreground shrink-0">XLSX</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Bleed Deep Forest Integrity Band */}
      <section
        id="integrity"
        className="py-24 px-6 bg-brand-dark text-[#F4FAF6] border-y border-white/10"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-12 lg:gap-16 items-center">
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-primary mb-3">
              Exam integrity
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#F4FAF6]">
              Fair exam enforcement directly in the browser
            </h2>
            <p className="mt-5 text-base text-[#A6B9AC] leading-relaxed max-w-lg">
              Candidates open a tokenized link and begin immediately—no desktop proctoring software,
              no browser extensions, and clear rules shown upfront.
            </p>

            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 gap-6 max-w-md">
              <div>
                <p className="text-xs text-[#A6B9AC]">Setup overhead</p>
                <p className="mt-1 text-lg font-semibold font-mono text-[#F4FAF6]">0 downloads</p>
              </div>
              <div>
                <p className="text-xs text-[#A6B9AC]">Violation handling</p>
                <p className="mt-1 text-lg font-semibold font-mono text-brand-primary">
                  Warn or auto-submit
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Policy Configurator */}
          <div className="rounded-2xl border border-white/15 bg-[#15241E] p-5 sm:p-7 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-2 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-brand-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-sm font-semibold text-[#F4FAF6]">
                  Test integrity policy
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-primary">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                {profileLabel}
              </span>
            </div>

            <div className="divide-y divide-white/10">
              {POLICY_TOGGLES.map((item) => {
                const enabled = policies[item.id];
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <label htmlFor={`policy-${item.id}`} className="cursor-pointer min-w-0">
                      <span className="block text-sm font-medium text-[#F4FAF6]">
                        {item.label}
                      </span>
                      <span className="block text-xs text-[#A6B9AC] mt-0.5">
                        {item.description}
                      </span>
                    </label>
                    <Switch
                      id={`policy-${item.id}`}
                      checked={enabled}
                      onCheckedChange={(checked) => togglePolicy(item.id, checked)}
                      className={cn(
                        'shrink-0 data-[state=checked]:bg-brand-primary data-[state=unchecked]:bg-white/20',
                        '[&>span]:bg-white data-[state=checked]:[&>span]:bg-brand-dark'
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono text-[#A6B9AC] tabular-nums">
              <span>{enabledCount} of 4 safeguards active</span>
              <span className="text-brand-primary">Per-assessment config</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
