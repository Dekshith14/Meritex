import React from 'react';
import { cn } from '@/lib/utils';

export interface LatinSquareProps {
  grid: (string | null)[][];
  targetRow?: number;
  targetCol?: number;
  letters?: string[];
  size?: 'sm' | 'md' | 'lg';
}

export const LatinSquareGrid: React.FC<LatinSquareProps> = ({
  grid,
  targetRow,
  targetCol,
  letters = ['A', 'B', 'C', 'D', 'E'],
  size = 'md',
}) => {
  const cellSize = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-14 h-14 text-xl' : 'w-11 h-11 text-base';

  return (
    <div className="flex flex-col items-center gap-3 my-4">
      <div className="inline-block p-2 bg-card border-2 border-border rounded-xl shadow-sm">
        <div className="flex flex-col gap-1">
          {grid.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1">
              {row.map((cell, cIdx) => {
                const isTarget = (targetRow !== undefined && targetCol !== undefined && rIdx === targetRow && cIdx === targetCol) || cell === '?';
                const hasValue = cell && cell !== '?';

                return (
                  <div
                    key={cIdx}
                    className={cn(
                      "flex items-center justify-center font-bold font-mono rounded-lg border transition-all",
                      cellSize,
                      isTarget
                        ? "bg-primary/10 border-primary text-primary ring-2 ring-primary/30 animate-pulse font-black"
                        : hasValue
                        ? "bg-muted/40 border-border text-foreground"
                        : "bg-background border-dashed border-border/80 text-transparent"
                    )}
                  >
                    {isTarget ? '?' : cell || ''}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
        <span>Available items:</span>
        <div className="flex gap-1.5 font-mono font-bold">
          {letters.map((l) => (
            <span key={l} className="px-1.5 py-0.5 rounded bg-muted border text-foreground">
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export interface FigureStep {
  // A step in a sequence can have shapes with positions, colors, rotations, etc.
  shapes?: {
    type: 'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'star' | 'dot' | 'line';
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | 'top' | 'bottom' | 'left' | 'right';
    filled?: boolean;
    rotation?: number; // degrees
    color?: string;
    size?: number; // 1 to 3
    coord?: { x: number; y: number }; // 0 to 100 percentage
  }[];
  // Or SVG paths/raw markup
  svgPath?: string;
  label?: string;
}

export interface FigureSequenceProps {
  steps: FigureStep[];
  options?: FigureStep[];
  size?: 'sm' | 'md' | 'lg';
}

const renderShape = (shape: NonNullable<FigureStep['shapes']>[0], idx: number) => {
  const fill = shape.filled ? (shape.color || 'currentColor') : 'none';
  const stroke = shape.color || 'currentColor';
  const strokeWidth = 2;

  // Position coordinates in a 100x100 viewBox
  let cx = 50;
  let cy = 50;

  if (shape.coord) {
    cx = shape.coord.x;
    cy = shape.coord.y;
  } else if (shape.position) {
    switch (shape.position) {
      case 'top-left': cx = 25; cy = 25; break;
      case 'top-right': cx = 75; cy = 25; break;
      case 'bottom-left': cx = 25; cy = 75; break;
      case 'bottom-right': cx = 75; cy = 75; break;
      case 'top': cx = 50; cy = 25; break;
      case 'bottom': cx = 50; cy = 75; break;
      case 'left': cx = 25; cy = 50; break;
      case 'right': cx = 75; cy = 50; break;
      case 'center': default: cx = 50; cy = 50; break;
    }
  }

  const baseSize = (shape.size || 2) * 8; // 8, 16, 24
  const rot = shape.rotation || 0;
  const transform = `rotate(${rot} ${cx} ${cy})`;

  switch (shape.type) {
    case 'circle':
      return <circle key={idx} cx={cx} cy={cy} r={baseSize} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
    case 'dot':
      return <circle key={idx} cx={cx} cy={cy} r={baseSize * 0.4} fill={stroke} />;
    case 'square':
      return (
        <rect
          key={idx}
          x={cx - baseSize}
          y={cy - baseSize}
          width={baseSize * 2}
          height={baseSize * 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          transform={transform}
        />
      );
    case 'diamond':
      return (
        <polygon
          key={idx}
          points={`${cx},${cy - baseSize * 1.3} ${cx + baseSize * 1.3},${cy} ${cx},${cy + baseSize * 1.3} ${cx - baseSize * 1.3},${cy}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          transform={transform}
        />
      );
    case 'triangle':
      return (
        <polygon
          key={idx}
          points={`${cx},${cy - baseSize * 1.2} ${cx + baseSize * 1.2},${cy + baseSize} ${cx - baseSize * 1.2},${cy + baseSize}`}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          transform={transform}
        />
      );
    case 'cross':
      return (
        <g key={idx} transform={transform} stroke={stroke} strokeWidth={strokeWidth + 1}>
          <line x1={cx - baseSize} y1={cy} x2={cx + baseSize} y2={cy} />
          <line x1={cx} y1={cy - baseSize} x2={cx} y2={cy + baseSize} />
        </g>
      );
    case 'line':
      return (
        <line
          key={idx}
          x1={cx - baseSize * 1.5}
          y1={cy}
          x2={cx + baseSize * 1.5}
          y2={cy}
          stroke={stroke}
          strokeWidth={strokeWidth + 1}
          transform={transform}
        />
      );
    default:
      return null;
  }
};

export const FigureBox: React.FC<{ step?: FigureStep; isTarget?: boolean; label?: string; size?: string }> = ({
  step,
  isTarget = false,
  label,
  size = 'w-24 h-24 sm:w-28 sm:h-28',
}) => {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={cn(
          "rounded-xl border-2 flex items-center justify-center relative bg-card transition-all overflow-hidden",
          size,
          isTarget
            ? "border-primary/60 bg-primary/5 border-dashed"
            : "border-border shadow-xs hover:border-foreground/30"
        )}
      >
        {isTarget ? (
          <span className="text-2xl font-black font-mono text-primary animate-pulse">?</span>
        ) : step ? (
          <svg viewBox="0 0 100 100" className="w-full h-full p-2 text-foreground">
            {/* Light inner coordinate frame */}
            <rect x="2" y="2" width="96" height="96" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.2" />
            {step.shapes?.map((shape, i) => renderShape(shape, i))}
          </svg>
        ) : null}
      </div>
      {label && <span className="text-xs font-semibold text-muted-foreground">{label}</span>}
    </div>
  );
};

export const FigureSequence: React.FC<FigureSequenceProps> = ({ steps }) => {
  return (
    <div className="my-5 flex flex-col items-center">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-3 bg-muted/20 border border-border rounded-2xl">
        {steps.map((step, idx) => (
          <React.Fragment key={idx}>
            <FigureBox step={step} label={`Step ${idx + 1}`} />
            {idx < steps.length - 1 && (
              <span className="text-muted-foreground font-bold text-lg hidden sm:inline">→</span>
            )}
          </React.Fragment>
        ))}
        <span className="text-muted-foreground font-bold text-lg hidden sm:inline">→</span>
        <FigureBox isTarget label="Step 5 (?)" />
      </div>
      <p className="text-xs text-muted-foreground mt-2 text-center">
        Analyze the transformation rules between successive steps and select the next figure.
      </p>
    </div>
  );
};
