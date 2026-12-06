import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MagicCard } from '@/components/ui/MagicCard';
import { Button } from '@/components/ui/button';
import { dashboardAPI } from '@/lib/api';
import {
  FileQuestion,
  ClipboardList,
  Users,
  TrendingUp,
  Plus,
  Upload,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface DashboardStats {
  totalQuestions: number;
  totalAssessments: number;
  totalCandidates: number;
  passRate: number;
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalQuestions: 0,
    totalAssessments: 0,
    totalCandidates: 0,
    passRate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await dashboardAPI.getStats();
      if (response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Questions',
      value: stats.totalQuestions,
      icon: FileQuestion,
      description: 'In your question bank',
      highlight: false,
    },
    {
      title: 'Assessments',
      value: stats.totalAssessments,
      icon: ClipboardList,
      description: 'Active assessments',
      highlight: false,
    },
    {
      title: 'Candidates',
      value: stats.totalCandidates,
      icon: Users,
      description: 'Total test takers',
      highlight: false,
    },
    {
      title: 'Pass Rate',
      value: `${stats.passRate}%`,
      icon: TrendingUp,
      description: 'Overall success rate',
      highlight: true,
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
          <div>
            <h1 className="heading-page">
              Welcome back, {user?.fullName || 'Recruiter'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Overview of your Meritex assessment workspace and candidate pipeline.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => navigate('/dashboard/questions')}>
              <Upload className="mr-2 h-4 w-4" />
              Upload Questions
            </Button>
            <Button onClick={() => navigate('/dashboard/assessments/new')}>
              <Plus className="mr-2 h-4 w-4" />
              Create Assessment
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {statCards.map((stat) => (
            <MagicCard key={stat.title} className="flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div
                  className={
                    stat.highlight
                      ? 'p-2 rounded-lg bg-brand-primary text-brand-dark'
                      : 'p-2 rounded-lg bg-surface-secondary text-foreground dark:text-brand-primary border border-border'
                  }
                >
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : stat.value}
                </div>
                <p className="text-xs text-muted-foreground mt-1.5">{stat.description}</p>
              </CardContent>
            </MagicCard>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MagicCard className="flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <span className="p-1.5 rounded-md bg-surface-secondary border border-border text-foreground dark:text-brand-primary">
                  <Upload className="h-4 w-4" />
                </span>
                Import Questions
              </CardTitle>
              <CardDescription>
                Upload a CSV file with your structured aptitude or domain questions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                Quickly populate your question bank by importing questions from a CSV file across
                Behavioral, Arithmetic, Logical Reasoning, Quantitative Aptitude, and custom domains.
              </p>
              <Button variant="outline" onClick={() => navigate('/dashboard/questions')}>
                Go to Question Bank
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </MagicCard>

          <MagicCard className="flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <span className="p-1.5 rounded-md bg-brand-primary text-brand-dark">
                  <ClipboardList className="h-4 w-4" />
                </span>
                Create Assessment
              </CardTitle>
              <CardDescription>
                Build a new skills evaluation for your candidates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
                Configure question distribution, set time limits, define passing thresholds,
                and generate a secure shareable link for candidates.
              </p>
              <Button onClick={() => navigate('/dashboard/assessments/new')}>
                Create New Assessment
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </MagicCard>
        </div>

        {/* Admin Quick Actions */}
        {(user.permissions?.includes('manage_roles') || user.roles?.includes('SUPER_ADMIN')) && (
          <MagicCard className="flex-col overflow-hidden">
            <div className="h-1 w-full bg-brand-primary" />
            <CardHeader>
              <CardTitle className="flex items-center gap-2.5 text-lg">
                <span className="p-1.5 rounded-md bg-brand-primary text-brand-dark">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                Organization Administration
              </CardTitle>
              <CardDescription>
                Manage users, team hierarchy, and role-based permissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-5 max-w-2xl leading-relaxed">
                As an administrator, you can onboard new managers and recruiters, define granular
                permission sets, and assign recruiters to specific team leads.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Button onClick={() => navigate('/dashboard/admin')}>
                  Go to Admin Panel
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <div className="inline-flex gap-2 items-center text-xs font-medium text-muted-foreground px-3 py-1 rounded-full bg-surface-secondary border border-border">
                  <span className="w-2 h-2 rounded-full bg-brand-dark dark:bg-brand-primary" />
                  Privileged Access Active
                </div>
              </div>
            </CardContent>
          </MagicCard>
        )}

        {/* Getting Started (if no data) */}
        {!loading && stats.totalQuestions === 0 && (
          <Card className="border-dashed border-border">
            <CardContent className="py-12">
              <div className="text-center">
                <div className="w-14 h-14 bg-brand-primary/35 dark:bg-brand-primary/15 rounded-xl flex items-center justify-center mx-auto mb-4 border border-brand-primary/40">
                  <FileQuestion className="h-7 w-7 text-foreground dark:text-brand-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Get Started with Meritex</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                  Start by uploading your question bank. Import questions from a CSV file
                  across all supported aptitude and technical domains.
                </p>
                <Button onClick={() => navigate('/dashboard/questions')}>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Your First Questions
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
