import { useState } from 'react';
import { useSearchParams, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { authAPI } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import PasswordValidator from '@/components/auth/PasswordValidator';
import { useToast } from '@/hooks/use-toast';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const token = searchParams.get('token');
  const { toast } = useToast();
  const { signOut } = useAuth();
  const location = useLocation();
  const isFirstLogin = location.state?.isFirstLogin || !!sessionStorage.getItem('auth_token');

  const isPasswordValid =
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      if (token) {
        await authAPI.resetPassword(token, password);
      } else if (isFirstLogin) {
        await authAPI.changePassword(password);
      } else {
        throw new Error('Missing reset token or authentication.');
      }

      setIsSuccess(true);
      toast({
        title: 'Success',
        description: 'Your password has been updated successfully.',
      });

      if (isFirstLogin) {
        signOut();
      }
    } catch (error: any) {
      setError(error.response?.data?.message || error.message || 'Failed to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-background text-foreground px-4 py-6">
        <div className="w-full max-w-6xl mx-auto flex justify-end">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md mx-auto my-auto">
          <div className="flex flex-col items-center mb-7">
            <BrandLogo variant="auto" size="lg" />
          </div>
          <Card className="border-border bg-card shadow-sm overflow-hidden animate-fade-in">
            <div className="bg-success h-1.5 w-full" />
            <CardHeader className="text-center pt-8">
              <div className="mx-auto mb-3">
                <CheckCircle2 className="w-11 h-11 text-success" />
              </div>
              <CardTitle className="text-2xl font-bold">Password Updated</CardTitle>
              <CardDescription className="text-sm mt-2">
                Your password has been updated. You can now sign in with your new credentials.
              </CardDescription>
            </CardHeader>
            <CardContent className="pb-8">
              <Button asChild className="w-full h-11 text-sm font-semibold">
                <Link to="/auth">Sign In Now</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
        <div className="text-center text-xs text-muted-foreground">Meritex &bull; Account Security</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground px-4 py-6">
      <div className="w-full max-w-6xl mx-auto flex justify-end">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto my-auto animate-fade-in py-8">
        <div className="flex flex-col items-center mb-7">
          <Link to="/" aria-label="Meritex Home" className="focus-ring rounded-md">
            <BrandLogo variant="auto" size="lg" />
          </Link>
        </div>

        <Card className="border-border bg-card shadow-sm overflow-hidden">
          <div className="bg-brand-primary h-1.5 w-full" />
          <CardHeader>
            <CardTitle className="text-2xl font-bold tracking-tight">Set New Password</CardTitle>
            <CardDescription>Create a secure password for your Meritex account.</CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <div className="bg-destructive/10 border border-destructive/20 p-3.5 rounded-lg flex gap-2.5 text-destructive mb-5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            <form onSubmit={handleReset} className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="new-password"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  New Password
                </Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className={cn(
                      'pr-11 h-11 bg-surface-secondary/50 border-border focus:bg-surface',
                      error && 'border-destructive focus-visible:ring-destructive'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-muted text-muted-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <PasswordValidator password={password} />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="confirm-password"
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Confirm New Password
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="h-11 bg-surface-secondary/50 border-border focus:bg-surface"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-sm font-semibold"
                disabled={isLoading || !isPasswordValid || password !== confirmPassword}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  'Update Password'
                )}
              </Button>

              <Button asChild variant="ghost" className="w-full">
                <Link to="/auth">Back to Sign In</Link>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="text-center text-xs text-muted-foreground">Meritex &bull; Account Security</div>
    </div>
  );
}
