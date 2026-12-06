import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ArrowRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Curate or import your bank',
    detail:
      'Add questions manually or bulk-upload across Behavioral, Arithmetic, Logical, Quantitative, and custom domains.',
  },
  {
    step: '02',
    title: 'Configure mix and dispatch',
    detail:
      'Set difficulty counts, duration windows, passing thresholds, and browser integrity rules—then send tokenized links.',
  },
  {
    step: '03',
    title: 'Review scorecards and export',
    detail:
      'Inspect automated grading, domain breakdowns, and violation logs, or export PDF and Excel reports.',
  },
];

interface RoleSpec {
  id: 'managers' | 'recruiters' | 'candidates';
  label: string;
  title: string;
  description: string;
  capabilities: string[];
  specKey: string;
  specValue: string;
}

const ROLE_SPECS: RoleSpec[] = [
  {
    id: 'managers',
    label: 'Hiring managers',
    title: 'Compare candidates against an explicit bar',
    description:
      'Define overall and per-domain passing thresholds before outreach starts, then inspect exact question responses before live interviews.',
    capabilities: [
      'Per-domain minimum floors alongside overall passing score',
      'Scoped cohort visibility across assigned recruiting teams',
      'Audit-ready PDF and Excel (.xlsx) scorecards for debriefs',
    ],
    specKey: 'Primary control',
    specValue: 'Domain-weighted calibration',
  },
  {
    id: 'recruiters',
    label: 'Recruiters',
    title: 'Run structured screening without manual grading',
    description:
      'Build reusable assessments from your team question bank, send secure invitation links, and track completion and expiry in real time.',
    capabilities: [
      'Bulk question upload with difficulty and domain tagging',
      'One-click email invitations with tracked token expiration',
      'Instant pass/fail status across every candidate cohort',
    ],
    specKey: 'Primary control',
    specValue: 'Tokenized candidate dispatch',
  },
  {
    id: 'candidates',
    label: 'Candidates',
    title: 'Calm, distraction-free testing in any browser',
    description:
      'Candidates open their unique link without creating an account or installing software—with clear rules, live timer, and light or dark mode.',
    capabilities: [
      'Zero desktop downloads or third-party browser extensions',
      'Upfront integrity rules and transparent section timer',
      'Accessible keyboard navigation and theme support',
    ],
    specKey: 'Primary control',
    specValue: 'Zero-install browser session',
  },
];

const FAQ_ITEMS = [
  {
    q: 'How does Meritex enforce exam integrity without downloads',
    a: 'Assessment creators can enable browser-native policies per test, including fullscreen enforcement, tab-switch warning limits with optional auto-submit, clipboard and right-click restrictions, print-screen guards, and window-resize logging.',
  },
  {
    q: 'Can we define custom assessment domains beyond built-in tracks',
    a: 'Yes. Meritex includes Behavioral, Arithmetic, Logical, and Quantitative domains out of the box and lets teams add custom domains for role-specific evaluations.',
  },
  {
    q: 'How are passing scores and domain thresholds evaluated',
    a: 'You set an overall passing percentage and optional per-domain minimums during assessment setup. Submissions are auto-graded immediately with per-question inspection.',
  },
  {
    q: 'Which report formats are supported for sharing results',
    a: 'Cohort tables and individual candidate scorecards export cleanly to PDF documents and Excel (.xlsx) spreadsheets.',
  },
  {
    q: 'Does Meritex support role-based team permissions',
    a: 'Yes. Administrators can organize recruiters under managers with scoped access to question banks, assessments, and candidate analytics.',
  },
];

/**
 * Editorial workflow timeline, role perspective switcher, and 2-column FAQ.
 */
export function WorkflowAndFaq() {
  const [activeRoleId, setActiveRoleId] = useState<RoleSpec['id']>('managers');
  const activeRole = ROLE_SPECS.find((r) => r.id === activeRoleId) ?? ROLE_SPECS[0];

  return (
    <>
      {/* Workflow & Role Matrix */}
      <section id="workflow" className="py-24 px-6 border-b border-border">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-14">
            <p className="text-sm font-medium text-muted-foreground mb-3">Workflow</p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-foreground leading-[1.12]">
              From question bank to hiring decision in three clear steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 pb-20 border-b border-border">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="space-y-3 min-w-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-semibold text-foreground bg-brand-primary/60 dark:bg-brand-primary/20 dark:text-brand-primary px-2 py-0.5 rounded">
                    {item.step}
                  </span>
                  <div className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-foreground tracking-tight pt-1">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Role Perspective Switcher */}
          <div className="pt-16 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-10 lg:gap-16 items-start">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground mb-3">
                Built for every participant
              </p>
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-foreground leading-tight mb-6">
                Tailored controls for each person in the loop
              </h3>
              <div
                className="flex flex-col border-l border-border"
                role="tablist"
                aria-label="Select team role"
              >
                {ROLE_SPECS.map((role) => {
                  const active = role.id === activeRole.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveRoleId(role.id)}
                      className={cn(
                        '-ml-px border-l-2 pl-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer focus-ring',
                        active
                          ? 'border-foreground dark:border-brand-primary text-foreground'
                          : 'border-transparent text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {role.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                <span className="text-xs font-mono text-muted-foreground">
                  {activeRole.specKey}
                </span>
                <span className="text-xs font-mono font-medium text-foreground">
                  {activeRole.specValue}
                </span>
              </div>

              <div className="space-y-3">
                <h4 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  {activeRole.title}
                </h4>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {activeRole.description}
                </p>
              </div>

              <ul className="space-y-3 pt-1">
                {activeRole.capabilities.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-foreground">
                    <Check
                      className="h-4 w-4 text-success shrink-0 mt-0.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center text-sm font-medium text-foreground hover:text-muted-foreground transition-colors focus-ring rounded-md"
                >
                  Open {activeRole.label.toLowerCase()} workspace
                  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial 2-Column FAQ */}
      <section id="faq" className="py-24 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16 items-start">
          <div className="lg:sticky lg:top-24 min-w-0">
            <p className="text-sm font-medium text-muted-foreground mb-3">
              Questions &amp; specifications
            </p>
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-foreground leading-tight mb-4">
              Practical details before you roll out
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Everything covered below is built into the core Meritex workspace—no add-on tiers
              required for proctoring or exports.
            </p>
          </div>

          <Accordion type="single" collapsible className="w-full border-t border-border min-w-0">
            {FAQ_ITEMS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`} className="border-b border-border">
                <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline py-5">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-5">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  );
}
