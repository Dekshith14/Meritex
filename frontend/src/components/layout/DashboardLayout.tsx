import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  FileQuestion,
  ClipboardList,
  Users,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ClipboardCheck,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BrandLogo } from '@/components/BrandLogo';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const navItems: { icon: React.ComponentType<{ className?: string }>; label: string; href: string; permission?: string }[] = [
  { icon: LayoutDashboard, label: 'Overview', href: '/dashboard' },
  { icon: FileQuestion, label: 'Question Bank', href: '/dashboard/questions' },
  { icon: ClipboardList, label: 'Assessments', href: '/dashboard/assessments' },
  { icon: ClipboardCheck, label: 'Domains', href: '/dashboard/domains' },
  { icon: Users, label: 'Candidates', href: '/dashboard/candidates' },
  { icon: ShieldCheck, label: 'Admin Panel', href: '/dashboard/admin', permission: 'manage_roles' },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const userInitials =
    user?.fullName
      ?.split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    'U';

  const currentNav =
    navItems.find(
      (item) =>
        location.pathname === item.href ||
        (item.href !== '/dashboard' && location.pathname.startsWith(item.href))
    ) || navItems[0];

  const visibleNavItems = navItems.filter((item) => {
    if (item.permission && !user?.permissions?.includes(item.permission)) {
      if (!user?.roles?.includes('SUPER_ADMIN')) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-surface/95 backdrop-blur-md border-b border-border z-50 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link to="/dashboard" className="flex items-center focus-ring rounded-md">
            <BrandLogo variant="auto" size="sm" />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full" aria-label="Account menu">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarFallback className="bg-brand-primary text-brand-dark text-xs font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium truncate">{user?.fullName || 'Recruiter'}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-brand-dark/50 backdrop-blur-xs z-40"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          'fixed top-0 left-0 h-full bg-sidebar border-r border-sidebar-border z-50 flex flex-col transition-all duration-200',
          collapsed ? 'w-[72px]' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            'h-16 flex items-center border-b border-sidebar-border px-4 shrink-0',
            collapsed ? 'justify-center px-2' : 'justify-between'
          )}
        >
          <Link
            to="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex items-center focus-ring rounded-md py-1"
            aria-label="Meritex Dashboard"
          >
            {collapsed ? (
              <BrandLogo variant="icon" size="sm" />
            ) : (
              <BrandLogo variant="auto" size="md" />
            )}
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className={cn(
              'hidden lg:inline-flex h-7 w-7 text-muted-foreground hover:text-foreground',
              collapsed && 'hidden'
            )}
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              (item.href !== '/dashboard' && location.pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-dark dark:bg-brand-primary"
                  />
                )}
                <item.icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    isActive
                      ? 'text-brand-dark dark:text-brand-primary'
                      : 'text-muted-foreground group-hover:text-sidebar-foreground'
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Expand Button when collapsed */}
        {collapsed && (
          <div className="hidden lg:flex justify-center py-2 border-t border-sidebar-border">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* User Footer */}
        <div className="p-3 border-t border-sidebar-border shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-sidebar-accent/60 transition-colors focus-ring',
                  collapsed && 'justify-center px-0'
                )}
                aria-label="Open user menu"
              >
                <Avatar className="h-8 w-8 border border-border shrink-0">
                  <AvatarFallback className="bg-brand-primary text-brand-dark text-xs font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                {!collapsed && (
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-sm font-medium truncate text-sidebar-foreground">
                      {user?.fullName || 'Recruiter'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user?.email}
                    </p>
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={collapsed ? 'center' : 'start'} side="top" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-medium truncate">{user?.fullName || 'Recruiter'}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div
        className={cn(
          'min-h-screen flex flex-col transition-all duration-200 pt-16 lg:pt-0',
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        )}
      >
        {/* Desktop Top Navigation Bar */}
        <header className="hidden lg:flex h-16 items-center justify-between px-8 border-b border-border bg-surface/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Meritex</span>
            <span className="text-muted-foreground/50">/</span>
            <span className="font-medium text-foreground">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="h-5 w-px bg-border" aria-hidden="true" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-9 px-2.5 gap-2.5 rounded-lg">
                  <Avatar className="h-7 w-7 border border-border">
                    <AvatarFallback className="bg-brand-primary text-brand-dark text-[11px] font-semibold">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground max-w-[140px] truncate">
                    {user?.fullName || 'Recruiter'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-sm font-medium truncate">{user?.fullName || 'Recruiter'}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
