import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff, Mail, AlertCircle, Lock, ArrowLeft } from 'lucide-react';
import { authAPI } from '@/lib/api';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const validateForm = () => {
    const newErrors: { identifier?: string; password?: string } = {};
    if (!identifier) newErrors.identifier = 'Employee ID or Email is required';
    if (!password && !isForgotPassword) newErrors.password = 'Password is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setErrors({});
    setIsLoading(true);

    try {
      const result = await signIn(identifier, password);

      if (result.forcePasswordReset) {
        setIsLoading(false);
        toast({
          title: 'Password change required',
          description: 'You must change your password before continuing.',
        });
        navigate('/reset-password', { state: { email: identifier, isFirstLogin: true } });
        return;
      }

      if (result.error) {
        toast({
          title: 'Sign in failed',
          description: result.error.response?.data?.message || 'Invalid credentials. Please try again.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier) {
      setErrors({ identifier: 'Email is required to reset password' });
      return;
    }

    setIsLoading(true);
    try {
      await authAPI.forgotPassword(identifier);
      toast({
        title: 'Reset link sent',
        description: 'If an account exists, a reset link has been sent to your email.',
      });
      setIsForgotPassword(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send reset link.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground px-4 py-6 relative">
      {/* Top Bar */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <ThemeToggle />
      </div>

      {/* Main Centered Auth Card */}
      <div className="w-full max-w-md mx-auto my-auto py-8">
        <div className="flex flex-col items-center mb-7">
          <Link to="/" aria-label="Meritex Home" className="mb-3 focus-ring rounded-md">
            <BrandLogo variant="auto" size="lg" />
          </Link>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-secondary text-muted-foreground border border-border">
            <Lock className="h-3 w-3 text-foreground dark:text-brand-primary" />
            Recruiter &amp; Administrator Access
          </span>
        </div>

        <Card className="border-border bg-card shadow-sm overflow-hidden">
          <div className="h-1 w-full bg-brand-primary" />
          <CardContent className="pt-7 px-6 sm:px-8 pb-8">
            <form onSubmit={isForgotPassword ? handleForgotPassword : handleSignIn} className="space-y-5">
              <div>
                <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
                  {isForgotPassword ? 'Reset Password' : 'Sign in to Meritex'}
                </CardTitle>
                <CardDescription className="text-muted-foreground text-sm mt-1.5">
                  {isForgotPassword
                    ? 'Enter your email address to receive a password reset link.'
                    : 'Manage your assessments, question banks, and candidates.'}
                </CardDescription>
              </div>

              {/* Email / Employee ID Field */}
              <div className="space-y-1.5">
                <Label htmlFor="identifier" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {isForgotPassword ? 'Email Address' : 'Employee ID or Email'}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="identifier"
                    placeholder={isForgotPassword ? 'you@company.com' : 'Enter your ID or email'}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoComplete="username"
                    className={cn(
                      'pl-10 h-11 bg-surface-secondary/50 border-border focus:bg-surface',
                      errors.identifier && 'border-destructive focus-visible:ring-destructive'
                    )}
                  />
                </div>
                {errors.identifier && (
                  <p className="text-xs font-medium text-destructive mt-1 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.identifier}
                  </p>
                )}
              </div>

              {/* Password Field */}
              {!isForgotPassword && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPassword(true)}
                      className="text-xs font-semibold text-foreground/80 hover:text-foreground dark:text-brand-primary dark:hover:text-brand-primary/80 transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      className={cn(
                        'pr-11 h-11 bg-surface-secondary/50 border-border focus:bg-surface',
                        errors.password && 'border-destructive focus-visible:ring-destructive'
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
                  {errors.password && (
                    <p className="text-xs font-medium text-destructive mt-1 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.password}
                    </p>
                  )}
                </div>
              )}

              {isForgotPassword && (
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="text-xs font-semibold text-foreground/80 hover:text-foreground dark:text-brand-primary transition-colors"
                  >
                    &larr; Back to Sign In
                  </button>
                </div>
              )}

              <Button type="submit" className="w-full h-11 text-sm font-semibold" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {isForgotPassword ? 'Sending Link...' : 'Signing In...'}
                  </>
                ) : isForgotPassword ? (
                  'Send Reset Link'
                ) : (
                  'Sign In to Dashboard'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <div className="text-center text-muted-foreground text-xs">
        Meritex &bull; Secure Corporate Gateway
      </div>
    </div>
  );
}
