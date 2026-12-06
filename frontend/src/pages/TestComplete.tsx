import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function TestComplete() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between px-4 py-6">
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between">
        <BrandLogo variant="auto" size="sm" />
        <ThemeToggle />
      </div>

      <Card className="max-w-md w-full mx-auto my-auto border-border bg-card shadow-sm overflow-hidden">
        <div className="h-1.5 w-full bg-brand-primary" />
        <CardContent className="pt-10 pb-8 text-center">
          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5 border border-success/20">
            <CheckCircle2 className="h-8 w-8 text-success" />
          </div>

          <h1 className="text-2xl font-bold mb-2">Assessment Complete</h1>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            Thank you for completing the assessment. Your responses have been recorded
            and will be reviewed by the hiring team.
          </p>

          <div className="bg-surface-secondary border border-border rounded-lg p-3.5 text-sm text-muted-foreground">
            <p>You may safely close this window now.</p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 text-muted-foreground text-xs">
        <span>Powered by</span>
        <BrandLogo variant="auto" size="xs" />
      </div>
    </div>
  );
}
