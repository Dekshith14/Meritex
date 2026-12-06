import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle2 } from 'lucide-react';
import { QuestionRenderer } from '@/components/questions/QuestionRenderer';

interface Question {
  id: string;
  domain: string;
  domain_name?: string;
  question_text: string;
  options: string[];
  correct_answer: number;
  difficulty: string;
}

interface QuestionDetailDialogProps {
  question: Question | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function QuestionDetailDialog({ question, open, onOpenChange }: QuestionDetailDialogProps) {
  if (!question) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Question Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* Domain & Difficulty */}
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {question.domain_name || question.domain}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {question.difficulty}
            </Badge>
          </div>

          {/* Render visual content (dMAT Latin Squares, Figure Sequences, or text) */}
          <QuestionRenderer
            questionText={question.question_text}
            options={question.options}
            selectedOption={question.correct_answer}
            interactive={false}
          />

          <div className="p-3 bg-muted/40 rounded-lg border text-xs text-muted-foreground flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Option {String.fromCharCode(65 + question.correct_answer)} is marked as the correct answer.</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
