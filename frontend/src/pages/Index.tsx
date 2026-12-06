import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { HeroStudio } from '@/components/landing/HeroStudio';
import { ArchitecturalSections } from '@/components/landing/ArchitecturalSections';
import { WorkflowAndFaq } from '@/components/landing/WorkflowAndFaq';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ArrowRight, Loader2, Menu } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Overview', href: '#workbench' },
  { label: 'Question bank', href: '#question-bank' },
  { label: 'Integrity', href: '#integrity' },
  { label: 'FAQ', href: '#faq' },
];

/**
 * Public Meritex homepage featuring an interactive evaluation studio and architectural ledger.
 */
export default function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground font-sans relative overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          Skip to main content
        </a>

        {/* Quiet Hairline Navigation */}
        <header className="fixed top-0 left-0 w-full z-50 border-b border-border/80 bg-background/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center focus-ring rounded-md" aria-label="Meritex Home">
              <BrandLogo variant="auto" size="md" />
            </Link>

            <nav className="hidden md:flex items-center gap-7" aria-label="Landing navigation">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md px-1 py-1 focus-ring"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <Link
                to="/auth"
                className="hidden sm:inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg transition-colors focus-ring"
              >
                Sign in
              </Link>
              <Button asChild className="hidden sm:inline-flex rounded-lg px-4 h-9 font-medium">
                <Link to="/auth">Get started</Link>
              </Button>

              {/* Mobile Navigation Drawer */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="md:hidden h-9 w-9 rounded-lg"
                    aria-label="Open navigation menu"
                  >
                    <Menu className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[290px] sm:w-[340px]">
                  <SheetHeader className="text-left pb-4 border-b border-border">
                    <SheetTitle>
                      <BrandLogo variant="auto" size="sm" />
                    </SheetTitle>
                  </SheetHeader>
                  <nav className="flex flex-col gap-2 py-6" aria-label="Mobile navigation">
                    {NAV_LINKS.map((item) => (
                      <SheetClose asChild key={item.href}>
                        <a
                          href={item.href}
                          className="flex items-center min-h-[44px] px-3 rounded-lg text-base font-medium text-foreground hover:bg-accent transition-colors focus-ring"
                        >
                          {item.label}
                        </a>
                      </SheetClose>
                    ))}
                  </nav>
                  <div className="flex flex-col gap-3 pt-4 border-t border-border">
                    <Button asChild variant="outline" className="h-11 rounded-lg font-medium">
                      <Link to="/auth">Sign in</Link>
                    </Button>
                    <Button asChild className="h-11 rounded-lg font-medium">
                      <Link to="/auth">
                        Get started
                        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </header>

        <main id="main-content">
          {/* Editorial Hero + Full-Width Interactive Studio */}
          <section className="pt-28 pb-16 lg:pt-36 lg:pb-24 px-6 border-b border-border bg-surface-secondary/35">
            <div className="max-w-7xl mx-auto">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-end mb-12 lg:mb-14"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground mb-4">
                    Talent and skills assessment platform
                  </p>
                  <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold tracking-[-0.035em] leading-[1.04] text-foreground">
                    Structured assessments built for measurable merit
                  </h1>
                </div>

                <div className="min-w-0 space-y-6 lg:pb-1">
                  <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                    Create domain-balanced tests, enforce browser exam integrity without plugins,
                    and grade candidate cohorts automatically.
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    <Button asChild size="lg" className="h-11 px-6 rounded-lg font-medium">
                      <Link to="/auth">
                        Start assessing
                        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <a
                      href="#workbench"
                      className="inline-flex items-center text-sm font-medium text-foreground hover:text-muted-foreground transition-colors px-2 py-2 rounded-lg focus-ring"
                    >
                      Try live preview
                    </a>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
                className="min-w-0"
              >
                <HeroStudio />
              </motion.div>
            </div>
          </section>

          {/* Architectural Capability Ledger & Browser Integrity Band */}
          <ArchitecturalSections />

          {/* Workflow Timeline, Role Matrix & 2-Column FAQ */}
          <WorkflowAndFaq />

          {/* Closing Conversion Band */}
          <section className="py-20 px-6 border-t border-border bg-surface-secondary/45">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl min-w-0">
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-foreground leading-tight">
                  Ready to standardize how your team evaluates talent
                </h2>
                <p className="mt-3 text-base text-muted-foreground leading-relaxed">
                  Set up your question bank, configure domain thresholds, and invite candidates in
                  minutes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button asChild size="lg" className="h-11 px-6 rounded-lg font-medium">
                  <Link to="/auth">
                    Launch Meritex
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 px-6 rounded-lg font-medium bg-surface"
                >
                  <Link to="/auth">Recruiter sign in</Link>
                </Button>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="py-16 px-6 border-t border-border bg-surface">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-12 mb-12">
              <div>
                <div className="mb-4">
                  <BrandLogo variant="auto" size="sm" />
                </div>
                <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                  Predictable, fair, and measurable talent discovery for modern hiring teams.
                </p>
              </div>
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-4">Platform</h3>
                <ul className="space-y-2.5 text-sm">
                  {NAV_LINKS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        className="text-foreground/80 hover:text-foreground transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-4">Access</h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link
                      to="/auth"
                      className="text-foreground/80 hover:text-foreground transition-colors"
                    >
                      Recruiter sign in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/dashboard"
                      className="text-foreground/80 hover:text-foreground transition-colors"
                    >
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-border text-muted-foreground text-xs">
              <p>&copy; {new Date().getFullYear()} Meritex. All rights reserved.</p>
              <p>Precision skills and talent assessment</p>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
