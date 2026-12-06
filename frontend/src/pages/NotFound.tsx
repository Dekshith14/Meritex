import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground px-4 py-6">
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="focus-ring rounded-md" aria-label="Meritex Home">
          <BrandLogo variant="auto" size="sm" />
        </Link>
        <ThemeToggle />
      </div>

      <div className="text-center max-w-md mx-auto my-auto space-y-5">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-brand-primary text-brand-dark text-xs font-mono font-semibold">
          404
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Button asChild>
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Return to Home
          </Link>
        </Button>
      </div>

      <div className="text-center text-xs text-muted-foreground">Meritex</div>
    </div>
  );
};

export default NotFound;
