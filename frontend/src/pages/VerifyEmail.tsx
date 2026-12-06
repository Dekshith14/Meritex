import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authAPI } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Please check your link.');
      return;
    }

    const verify = async () => {
      try {
        const response = (await authAPI.verifyEmail(token)) as any;
        setStatus('success');
        setMessage(response.message || 'Your email has been verified successfully!');
      } catch (error: any) {
        setStatus('error');
        setMessage(error.message || 'Verification failed. The link may be invalid or expired.');
      }
    };

    verify();
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground px-4 py-6">
      <div className="w-full max-w-6xl mx-auto flex justify-end">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto my-auto animate-fade-in">
        <div className="flex flex-col items-center mb-7">
          <Link to="/" aria-label="Meritex Home" className="focus-ring rounded-md">
            <BrandLogo variant="auto" size="lg" />
          </Link>
        </div>

        <Card className="border-border bg-card shadow-sm overflow-hidden">
          <div
            className={`h-1.5 w-full ${
              status === 'success'
                ? 'bg-success'
                : status === 'error'
                ? 'bg-destructive'
                : 'bg-brand-primary'
            }`}
          />

          <CardHeader className="text-center pt-8">
            <div className="mx-auto mb-3">
              {status === 'loading' && <Loader2 className="w-11 h-11 text-primary animate-spin" />}
              {status === 'success' && <CheckCircle2 className="w-11 h-11 text-success" />}
              {status === 'error' && <XCircle className="w-11 h-11 text-destructive" />}
            </div>
            <CardTitle className="text-2xl font-bold">
              {status === 'loading' && 'Verifying Email...'}
              {status === 'success' && 'Email Verified'}
              {status === 'error' && 'Verification Failed'}
            </CardTitle>
            <CardDescription className="text-sm mt-2">{message}</CardDescription>
          </CardHeader>

          <CardContent className="pb-8">
            {status === 'success' ? (
              <Button asChild className="w-full h-11 text-sm font-semibold">
                <Link to="/auth">Sign In Now</Link>
              </Button>
            ) : status === 'error' ? (
              <div className="space-y-3">
                <Button asChild variant="outline" className="w-full h-11 text-sm font-semibold">
                  <Link to="/auth">Back to Sign In</Link>
                </Button>
                <p className="text-center text-xs text-muted-foreground mt-3">
                  Need help? Contact your Meritex organization administrator.
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="text-center text-xs text-muted-foreground">
        Meritex &bull; Email Verification
      </div>
    </div>
  );
}
