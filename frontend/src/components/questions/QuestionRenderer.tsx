import React from 'react';
import { LatinSquareGrid, FigureSequence, FigureBox } from './DMatVisualizer';

interface QuestionRendererProps {
  questionText: string;
  options: string[];
  selectedOption?: number | null;
  onSelectOption?: (index: number) => void;
  interactive?: boolean;
}

// Helper to extract JSON between a tag prefix and closing ']'
function extractTagPayload(text: string, tagPrefix: string): { payload: any; fullMatch: string } | null {
  const startIndex = text.indexOf(tagPrefix);
  if (startIndex === -1) return null;

  const jsonStart = startIndex + tagPrefix.length;
  // Find matching bracket or end bracket
  const endIndex = text.lastIndexOf(']');
  if (endIndex === -1 || endIndex <= jsonStart) return null;

  // Find the exact closing bracket for the tag by scanning
  let depth = 0;
  let jsonEnd = -1;
  for (let i = jsonStart; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        // Found end of root JSON object
        jsonEnd = i + 1;
        break;
      }
    }
  }

  if (jsonEnd === -1) return null;

  const jsonStr = text.substring(jsonStart, jsonEnd).trim();
  // Check if followed by ']'
  const tagEnd = text.indexOf(']', jsonEnd);
  if (tagEnd === -1) return null;

  try {
    const parsed = JSON.parse(jsonStr);
    return {
      payload: parsed,
      fullMatch: text.substring(startIndex, tagEnd + 1),
    };
  } catch (e) {
    console.error('Failed to parse tag payload for ' + tagPrefix, e);
    return null;
  }
}

export const QuestionRenderer: React.FC<QuestionRendererProps> = ({
  questionText,
  options,
  selectedOption,
  onSelectOption,
  interactive = true,
}) => {
  let parsedLatinSquare: any = null;
  let parsedFigureSequence: any = null;
  let cleanText = questionText;

  // Extract Latin Square
  const lsTag = extractTagPayload(questionText, '[LATIN_SQUARE:');
  if (lsTag) {
    parsedLatinSquare = lsTag.payload;
    cleanText = cleanText.replace(lsTag.fullMatch, '').trim();
  }

  // Extract Figure Sequence
  const fsTag = extractTagPayload(questionText, '[FIGURE_SEQUENCE:');
  if (fsTag) {
    parsedFigureSequence = fsTag.payload;
    cleanText = cleanText.replace(fsTag.fullMatch, '').trim();
  }

  // Also extract [FIGURE: {...}] in options
  const renderedOptions = options.map((opt) => {
    const figTag = extractTagPayload(opt, '[FIGURE:');
    if (figTag) {
      const optLabel = opt.replace(figTag.fullMatch, '').trim();
      return { isFigure: true, data: figTag.payload, text: optLabel };
    }
    return { isFigure: false, text: opt };
  });

  return (
    <div className="space-y-4">
      {/* Question Narrative */}
      <div className="text-lg font-medium leading-relaxed text-foreground whitespace-pre-wrap">
        {cleanText}
      </div>

      {/* Render Latin Square if detected */}
      {parsedLatinSquare && (
        <LatinSquareGrid
          grid={parsedLatinSquare.grid}
          letters={parsedLatinSquare.letters}
          targetRow={parsedLatinSquare.targetRow}
          targetCol={parsedLatinSquare.targetCol}
        />
      )}

      {/* Render Figure Sequence if detected */}
      {parsedFigureSequence && (
        <FigureSequence steps={parsedFigureSequence.steps} />
      )}

      {/* Options Rendering */}
      <div className="space-y-3 pt-2">
        {renderedOptions.map((opt, index) => {
          const isSelected = selectedOption === index;

          return (
            <div
              key={index}
              onClick={() => interactive && onSelectOption && onSelectOption(index)}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                interactive ? 'cursor-pointer hover:border-primary/50' : ''
              } ${
                isSelected
                  ? 'bg-primary/5 border-primary ring-1 ring-primary'
                  : 'bg-card border-border hover:bg-muted/30'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  isSelected ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                }`}
              >
                {isSelected && <div className="w-2 h-2 rounded-full bg-primary-foreground" />}
              </div>

              {opt.isFigure ? (
                <div className="flex items-center gap-4">
                  <FigureBox step={opt.data} size="w-20 h-20" />
                  {opt.text && <span className="text-base font-medium">{opt.text}</span>}
                </div>
              ) : (
                <span className="text-base font-medium text-foreground">{opt.text}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
