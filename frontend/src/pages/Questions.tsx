import { useEffect, useState, useCallback, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Can } from '@/auth/PermissionContext';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { MagicCard } from '@/components/ui/MagicCard';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { questionsAPI, domainsAPI } from '@/lib/api';
import {
  Upload,
  Search,
  FileQuestion,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  Info,
  Brain,
  Calculator,
  Users,
  BarChart3,
  Database,
  Code2,
  Cpu,
  Layers,
  Sparkles,
  Pencil
} from 'lucide-react';
import QuestionDetailDialog from '@/components/questions/QuestionDetailDialog';
import DeleteConfirmDialog from '@/components/questions/DeleteConfirmDialog';
import EditQuestionDialog from '@/components/questions/EditQuestionDialog';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface Question {
  id: string;
  domain: string;
  domain_id: string;
  domain_name?: string;
  question_text: string;
  options: string[];
  correct_answer: number;
  difficulty: string;
  created_at: string;
}

interface Domain {
  id: string;
  name: string;
  slug: string;
  question_count?: number;
}

const DOMAIN_STYLES: Record<string, { 
  icon: any;
}> = {
  'arithmetic': { icon: Calculator },
  'behavioral': { icon: Users },
  'logical_reasoning': { icon: Brain },
  'quantitative_aptitude': { icon: BarChart3 },
  'big_data': { icon: Database },
  'data_analytics': { icon: BarChart3 },
  'sap_abap': { icon: Code2 }
};

const DEFAULT_STYLE = {
  icon: Layers
};

export default function Questions() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const canWrite = (user as any)?.permissions?.includes('create_questions') ||
    (user as any)?.permissions?.includes('all') ||
    (user as any)?.roles?.includes('SUPER_ADMIN');

  const [questions, setQuestions] = useState<Question[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(10);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<any[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAllSelectedGlobally, setIsAllSelectedGlobally] = useState(false);
  const [viewQuestion, setViewQuestion] = useState<Question | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [editQuestion, setEditQuestion] = useState<Question | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[]>([]);
  const [usedInAssessmentsCount, setUsedInAssessmentsCount] = useState(0);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to page 1 on search
      setSelectedIds(new Set());
      setIsAllSelectedGlobally(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchInitialData();
    }
  }, [user]);

  // Refetch when page or filters change
  useEffect(() => {
    if (user && !initialLoading) {
      fetchQuestions();
    }
  }, [currentPage, domainFilter, debouncedSearch, difficultyFilter]);

  const fetchInitialData = async () => {
    setInitialLoading(true);
    setLoading(true);
    try {
      const isManager = (user as any)?.roles?.includes('MANAGER');
      const isRecruiter = (user as any)?.roles?.includes('RECRUITER');

      let fetchPromise;
      if (isManager) {
        fetchPromise = questionsAPI.getMyDomain({
          page: 1,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      } else if (isRecruiter) {
        fetchPromise = questionsAPI.getAssigned({
          page: 1,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      } else {
        fetchPromise = questionsAPI.getAll({
          page: 1,
          limit: rowsPerPage,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          search: debouncedSearch || undefined,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      }

      const [domainsRes, questionsRes] = await Promise.all([
        domainsAPI.getAll(),
        fetchPromise
      ]);

      setDomains(domainsRes.data || []);
      setTotalCount((questionsRes as any).total || 0);

      const transformedData = (questionsRes.data || []).map((q: any) => ({
        id: q.id,
        domain: q.domain,
        domain_id: q.domainId,
        domain_name: q.domainName,
        question_text: q.questionText,
        options: Array.isArray(q.options) ? q.options : JSON.parse((q.options as string) || '[]'),
        correct_answer: q.correctAnswer,
        difficulty: q.difficulty,
        created_at: q.createdAt,
      }));

      setQuestions(transformedData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setInitialLoading(false);
      setLoading(false);
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const isManager = (user as any)?.roles?.includes('MANAGER');
      const isRecruiter = (user as any)?.roles?.includes('RECRUITER');

      let questionsPromise;
      if (isManager) {
        questionsPromise = questionsAPI.getMyDomain({
          page: currentPage,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      } else if (isRecruiter) {
        questionsPromise = questionsAPI.getAssigned({
          page: currentPage,
          limit: rowsPerPage,
          search: debouncedSearch || undefined,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      } else {
        questionsPromise = questionsAPI.getAll({
          page: currentPage,
          limit: rowsPerPage,
          domainId: domainFilter === 'all' ? undefined : domainFilter,
          search: debouncedSearch || undefined,
          difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter
        });
      }

      const [questionsRes, domainsRes] = await Promise.all([
        questionsPromise,
        domainsAPI.getAll()
      ]);

      const response = questionsRes as any;
      setTotalCount(response.total || 0);
      setDomains(domainsRes.data || []);

      const transformedData = (response.data || []).map((q: any) => ({
        id: q.id,
        domain: q.domain,
        domain_id: q.domainId,
        domain_name: q.domainName,
        question_text: q.questionText,
        options: Array.isArray(q.options) ? q.options : JSON.parse((q.options as string) || '[]'),
        correct_answer: q.correctAnswer,
        difficulty: q.difficulty,
        created_at: q.createdAt,
      }));
      setQuestions(transformedData);
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const parseCSVRow = useCallback((row: string): string[] => {
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      const nextChar = row[i + 1];
      if (inQuotes) {
        if (char === '"' && nextChar === '"') { current += '"'; i++; }
        else if (char === '"') inQuotes = false;
        else current += char;
      } else {
        if (char === '"') inQuotes = true;
        else if (char === ',') { fields.push(current.trim()); current = ''; }
        else current += char;
      }
    }
    fields.push(current.trim());
    return fields;
  }, []);

  const parseCSV = useCallback((text: string): any[] => {
    const lines = text.trim().replace(/\r\n/g, '\n').split('\n');
    if (lines.length < 2) throw new Error('CSV must have a header row');
    const headers = parseCSVRow(lines[0]).map((h) => h.toLowerCase());
    const requiredHeaders = ['domain', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer'];
    const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
    if (missingHeaders.length > 0) throw new Error(`Missing: ${missingHeaders.join(', ')}`);

    const domainIndex = headers.indexOf('domain');
    const questionIndex = headers.indexOf('question');
    const optionAIndex = headers.indexOf('option_a');
    const optionBIndex = headers.indexOf('option_b');
    const optionCIndex = headers.indexOf('option_c');
    const optionDIndex = headers.indexOf('option_d');
    const correctIndex = headers.indexOf('correct_answer');
    const difficultyIndex = headers.indexOf('difficulty');

    const parsed: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVRow(line);
      const domainSlug = values[domainIndex]?.toLowerCase().replace(/\s+/g, '_');
      const domainName = values[domainIndex];
      const matchingDomain = domains.find(d => d.slug === domainSlug || d.name.toLowerCase() === domainName?.toLowerCase());

      const correctAnswer = parseInt(values[correctIndex]);
      if (isNaN(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) continue;
      const cleanValue = (v: string) => v?.replace(/^"|"$/g, '') || '';
      parsed.push({
        domain: matchingDomain?.slug || domainSlug,
        domain_id: matchingDomain?.id,
        domain_name: matchingDomain?.name || domainName,
        question_text: cleanValue(values[questionIndex]),
        options: [cleanValue(values[optionAIndex]), cleanValue(values[optionBIndex]), cleanValue(values[optionCIndex]), cleanValue(values[optionDIndex])],
        correct_answer: correctAnswer,
        difficulty: difficultyIndex >= 0 ? cleanValue(values[difficultyIndex]) || 'medium' : 'medium',
      });
    }
    return parsed;
  }, [parseCSVRow, domains]);

  const [duplicateWarning, setDuplicateWarning] = useState<number>(0);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadPreview([]);
    setDuplicateWarning(0);
    try {
      const text = await file.text();
      const parsed = parseCSV(text);
      
      // Duplicate detection against existing questions in memory
      const existingTexts = new Set(questions.map(q => q.question_text.trim().toLowerCase()));
      const duplicates = parsed.filter(p => existingTexts.has(p.question_text.trim().toLowerCase()));
      setDuplicateWarning(duplicates.length);

      setUploadPreview(parsed);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to parse CSV');
    }
  };

  const handleConfirmUpload = async () => {
    if (uploadPreview.length === 0) return;
    setUploading(true);
    try {
      const questionsToInsert = uploadPreview.map((q) => ({
        domain: q.domain,
        domainName: q.domain_name,
        domain_id: q.domain_id,
        questionText: q.question_text,
        options: q.options,
        correctAnswer: q.correct_answer,
        difficulty: q.difficulty,
      }));
      await questionsAPI.bulkCreate(questionsToInsert);
      toast({ title: 'Success!', description: `${questionsToInsert.length} questions imported` });
      setUploadOpen(false);
      setUploadPreview([]);
      fetchQuestions();
    } catch (error) {
      toast({ title: 'Upload failed', variant: 'destructive' });
    } finally { setUploading(false); }
  };

  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const handleDeleteClick = async (ids: string[] | 'all') => {
    if (ids === 'all') {
      setIsDeletingAll(true);
      setDeleteTargetIds([]);
    } else {
      setIsDeletingAll(false);
      setDeleteTargetIds(ids);
    }

    const filters = {
      domainId: domainFilter === 'all' ? undefined : domainFilter,
      difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
      search: debouncedSearch || undefined
    };

    const response = await questionsAPI.checkUsage(ids, filters);
    setUsedInAssessmentsCount(response.data.usedCount || 0);
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      const filters = {
        domainId: domainFilter === 'all' ? undefined : domainFilter,
        difficulty: difficultyFilter === 'all' ? undefined : difficultyFilter,
        search: debouncedSearch || undefined
      };

      await questionsAPI.bulkDelete(isDeletingAll ? 'all' : deleteTargetIds, filters);
      fetchQuestions(); // Sync with API count
      setSelectedIds(new Set());
      setIsAllSelectedGlobally(false);
      toast({ title: 'Deleted', description: `Questions removed successfully` });
    } catch (error) {
      toast({ title: 'Error', variant: 'destructive' });
    } finally { setDeleteOpen(false); }
  };

  const downloadTemplate = () => {
    const headers = ['domain', 'question', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer', 'difficulty'];
    const exampleRow = ['Arithmetic', 'What is 5 + 7?', '10', '11', '12', '13', '2', 'easy'];
    const csvContent = [headers, exampleRow].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "questions_template.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const domainIdToSlug = domains.reduce((acc, d) => { acc[d.id] = d.slug; return acc; }, {} as Record<string, string>);
  const slugToDomainId = domains.reduce((acc, d) => { acc[d.slug] = d.id; return acc; }, {} as Record<string, string>);

  const totalPages = Math.ceil(totalCount / rowsPerPage);

  if (authLoading || !user) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Question Bank</h1>
              {!initialLoading && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border tabular-nums">
                  {totalCount} total
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Shared repository for assessment questions across domains.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canWrite && selectedIds.size > 0 && (
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => handleDeleteClick(isAllSelectedGlobally ? 'all' : Array.from(selectedIds))}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete ({isAllSelectedGlobally ? totalCount : selectedIds.size})
              </Button>
            )}
            {canWrite && (
              <>
                <Button variant="outline" size="sm" onClick={downloadTemplate}>
                  <Upload className="mr-2 h-4 w-4 rotate-180" /> Download Template
                </Button>
                <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Upload className="mr-2 h-4 w-4" /> Upload CSV
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-xl">
                    <DialogHeader>
                      <DialogTitle>Import Questions</DialogTitle>
                      <DialogDescription>
                        Upload a CSV file containing domain, question, option_a to option_d, correct_answer, and difficulty.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                      <div 
                        className={cn(
                          "relative border border-dashed rounded-lg p-6 transition-colors group flex flex-col items-center justify-center gap-2 text-center",
                          uploadPreview.length > 0 ? "border-primary/50 bg-primary/5" : "border-border hover:border-foreground/30 hover:bg-muted/40"
                        )}
                      >
                        <input
                          type="file"
                          accept=".csv"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          onChange={handleFileUpload}
                          id="csv-upload"
                        />
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-muted text-foreground">
                          {uploadPreview.length > 0 ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Upload className="h-5 w-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {uploadPreview.length > 0 ? "File ready for import" : "Click or drag CSV here"}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {uploadPreview.length > 0 ? `${uploadPreview.length} questions parsed` : "CSV up to 5MB"}
                          </p>
                        </div>

                        {uploadPreview.length > 0 && (
                          <div className="flex flex-col gap-2 items-center">
                            <div className="flex items-center gap-2 px-3 py-1 bg-background border border-border rounded text-xs text-muted-foreground">
                              <FileQuestion className="h-3.5 w-3.5" />
                              <span className="truncate max-w-[200px]">
                                {(document.getElementById('csv-upload') as HTMLInputElement)?.files?.[0]?.name || 'dataset.csv'}
                              </span>
                            </div>
                            {duplicateWarning > 0 && (
                              <div className="flex items-center gap-1.5 text-xs text-warning bg-warning/10 border border-warning/25 px-3 py-1 rounded">
                                <AlertCircle className="h-3.5 w-3.5" />
                                <span>Notice: {duplicateWarning} potentially matching existing questions found.</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {uploadError && (
                        <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3 flex items-start gap-2.5 text-sm">
                          <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-destructive">Upload Error</p>
                            <p className="text-xs text-destructive/80 mt-0.5">{uploadError}</p>
                          </div>
                        </div>
                      )}

                      {uploadPreview.length > 0 && (
                        <div className="flex justify-end gap-2 pt-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              setUploadPreview([]);
                              setUploadError(null);
                              const input = document.getElementById('csv-upload') as HTMLInputElement;
                              if (input) input.value = '';
                            }}
                            disabled={uploading}
                          >
                            Cancel
                          </Button>
                          <Button 
                            size="sm"
                            onClick={handleConfirmUpload} 
                            disabled={uploading} 
                          >
                            {uploading ? (
                              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Importing...</>
                            ) : (
                              `Confirm Import (${uploadPreview.length} questions)`
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        </div>

        {/* Informational banner */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-border bg-muted/40 text-xs text-muted-foreground">
          <Info className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
          <span>
            {(user as any)?.roles?.includes('MANAGER') || (user as any)?.roles?.includes('RECRUITER')
              ? "Question bank access is scoped to your assigned domain and managerial permissions."
              : "Questions in this bank are organization-wide and available for reuse in assessments."
            }
          </span>
        </div>

        {/* Domain Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-3">
          {initialLoading ? (
            Array(7).fill(0).map((_, i) => (
              <div key={i} className="min-h-[84px] rounded-lg border border-border bg-card p-3 space-y-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-6 w-12" />
              </div>
            ))
          ) : (
            domains.map((domain: any) => {
              const isActive = domainFilter === domain.id || domainFilter === domain.slug;
              const style = DOMAIN_STYLES[domain.slug] || DEFAULT_STYLE;
              const Icon = style.icon;

              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => {
                    const nextFilter = isActive ? 'all' : domain.id;
                    setDomainFilter(nextFilter);
                    setCurrentPage(1);
                    setSelectedIds(new Set());
                    setIsAllSelectedGlobally(false);
                  }}
                  className={cn(
                    "text-left p-3 rounded-lg border transition-all flex flex-col justify-between min-h-[84px] group relative",
                    isActive 
                      ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary" 
                      : "border-border bg-card hover:border-foreground/20 hover:bg-muted/30 text-foreground"
                  )}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <span className="text-xs font-medium text-muted-foreground leading-snug break-words">
                      {domain.name}
                    </span>
                    <Icon className={cn("h-4 w-4 text-muted-foreground shrink-0 mt-0.5", isActive && "text-primary")} />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-xl font-semibold tabular-nums text-foreground tracking-tight">
                      {domain.question_count ?? 0}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-normal">
                      questions
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Global Selection Banner */}
        {selectedIds.size === questions.length && totalCount > questions.length && (
          <div className="bg-muted/60 border border-border rounded-lg px-4 py-2.5 flex items-center justify-between text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <span>
                All <strong>{questions.length}</strong> questions on this page are selected.{' '}
                {isAllSelectedGlobally ? (
                  <span className="font-semibold text-foreground">All {totalCount} questions selected across all pages.</span>
                ) : (
                  <span>Select all <strong>{totalCount}</strong> questions in this view?</span>
                )}
              </span>
            </div>
            {!isAllSelectedGlobally ? (
              <Button
                variant="link"
                size="sm"
                className="font-medium h-auto p-0 text-xs text-primary underline"
                onClick={() => setIsAllSelectedGlobally(true)}
              >
                Select all {totalCount} questions
              </Button>
            ) : (
              <Button
                variant="link"
                size="sm"
                className="font-medium h-auto p-0 text-xs text-muted-foreground underline"
                onClick={() => {
                  setSelectedIds(new Set());
                  setIsAllSelectedGlobally(false);
                }}
              >
                Clear selection
              </Button>
            )}
          </div>
        )}

        {/* Filters and Controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search questions..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              className="pl-9 h-9 text-sm bg-background border-border" 
            />
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground whitespace-nowrap">Difficulty:</span>
            <Select value={difficultyFilter} onValueChange={(val) => {
              setDifficultyFilter(val);
              setCurrentPage(1);
              setSelectedIds(new Set());
            }}>
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All</SelectItem>
                <SelectItem value="easy" className="text-xs">Easy</SelectItem>
                <SelectItem value="medium" className="text-xs">Medium</SelectItem>
                <SelectItem value="hard" className="text-xs">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow className="border-b border-border hover:bg-transparent">
                {canWrite && (
                  <TableHead className="w-10 px-4">
                    <Checkbox
                      checked={selectedIds.size === questions.length && questions.length > 0}
                      onCheckedChange={() => {
                        if (selectedIds.size === questions.length) {
                          setSelectedIds(new Set());
                          setIsAllSelectedGlobally(false);
                        } else {
                          setSelectedIds(new Set(questions.map(q => q.id)));
                        }
                      }}
                    />
                  </TableHead>
                )}
                <TableHead className="w-[140px] font-medium text-xs text-muted-foreground px-4">Domain</TableHead>
                <TableHead className="w-[100px] font-medium text-xs text-muted-foreground">Difficulty</TableHead>
                <TableHead className="font-medium text-xs text-muted-foreground">Question Content</TableHead>
                <TableHead className="text-right w-[110px] font-medium text-xs text-muted-foreground px-4">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && questions.length === 0 ? (
                Array(rowsPerPage).fill(0).map((_, i) => (
                  <TableRow key={i} className="h-14 border-b border-border">
                    {canWrite && <TableCell className="px-4"><Skeleton className="h-4 w-4" /></TableCell>}
                    <TableCell className="px-4"><Skeleton className="h-5 w-20 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-3/4 rounded" /></TableCell>
                    <TableCell className="text-right px-4">
                      <div className="flex justify-end gap-1">
                        <Skeleton className="h-7 w-7 rounded" />
                        <Skeleton className="h-7 w-7 rounded" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : questions.length === 0 ? (
                <TableRow className="h-64">
                  <TableCell colSpan={canWrite ? 5 : 4} className="text-center">
                    <div className="flex flex-col items-center justify-center space-y-3 py-8">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                        <FileQuestion className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">No questions found</p>
                        <p className="text-xs text-muted-foreground">Try adjusting your search terms or filters</p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => {
                          setSearchQuery('');
                          setDomainFilter('all');
                          setDifficultyFilter('all');
                        }}
                      >
                        Reset filters
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                questions.map((q) => (
                  <TableRow
                    key={q.id}
                    className={cn(
                      "h-14 border-b border-border hover:bg-muted/30 transition-colors",
                      loading && "opacity-50 pointer-events-none"
                    )}
                  >
                    {canWrite && (
                      <TableCell className="px-4">
                        <Checkbox 
                          checked={selectedIds.has(q.id)} 
                          onCheckedChange={() => {
                            const next = new Set(selectedIds);
                            if (next.has(q.id)) next.delete(q.id); else next.add(q.id);
                            setSelectedIds(next);
                          }} 
                        />
                      </TableCell>
                    )}
                    <TableCell className="px-4">
                      <span className="inline-flex items-center text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">
                        {q.domain_name || q.domain}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={cn(
                        "inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded capitalize border",
                        q.difficulty === 'easy' ? "text-success bg-success/10 border-success/25" :
                        q.difficulty === 'medium' ? "text-warning bg-warning/10 border-warning/25" :
                        "text-destructive bg-destructive/10 border-destructive/25"
                      )}>
                        {q.difficulty}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-md text-sm text-foreground">
                      <div className="truncate font-normal" title={q.question_text}>
                        {q.question_text}
                      </div>
                    </TableCell>
                    <TableCell className="text-right px-4">
                      <div className="flex justify-end items-center gap-0.5">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                          onClick={() => { setViewQuestion(q); setViewOpen(true); }}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canWrite && (
                          <>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
                              onClick={() => { setEditQuestion(q); setEditOpen(true); }}
                              title="Edit Question"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" 
                              onClick={() => handleDeleteClick([q.id])}
                              title="Delete Question"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => {
                      setCurrentPage(p => Math.max(1, p - 1));
                      if (!isAllSelectedGlobally) setSelectedIds(new Set());
                    }}
                    className={cn("cursor-pointer", currentPage === 1 && "pointer-events-none opacity-50")}
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;

                  return (
                    <PaginationItem key={pageNum}>
                      <PaginationLink
                        isActive={currentPage === pageNum}
                        onClick={() => {
                          setCurrentPage(pageNum);
                          if (!isAllSelectedGlobally) setSelectedIds(new Set());
                        }}
                        className="cursor-pointer"
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => {
                      setCurrentPage(p => Math.min(totalPages, p + 1));
                      if (!isAllSelectedGlobally) setSelectedIds(new Set());
                    }}
                    className={cn("cursor-pointer", currentPage === totalPages && "pointer-events-none opacity-50")}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <QuestionDetailDialog question={viewQuestion} open={viewOpen} onOpenChange={setViewOpen} />
      <EditQuestionDialog question={editQuestion} domains={domains} open={editOpen} onOpenChange={setEditOpen} onSuccess={fetchQuestions} />
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        count={isDeletingAll ? totalCount : deleteTargetIds.length}
        usedInAssessments={usedInAssessmentsCount}
        onConfirm={handleDeleteConfirm}
      />
    </DashboardLayout>
  );
}
