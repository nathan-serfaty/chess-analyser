'use client';

import type { MoveClassification } from '@/types/chess';

interface MoveAnnotationProps {
  classification: MoveClassification;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const annotationStyles: Record<MoveClassification, {
  emoji: string;
  color: string;
  bgColor: string;
  label: string;
}> = {
  brilliant: {
    emoji: '!!',
    color: '#1cada6',
    bgColor: 'rgba(28, 173, 166, 0.2)',
    label: 'Brilliant!',
  },
  great: {
    emoji: '!',
    color: '#5c8bb0',
    bgColor: 'rgba(92, 139, 176, 0.2)',
    label: 'Great Move',
  },
  best: {
    emoji: '★',
    color: '#96bc4b',
    bgColor: 'rgba(150, 188, 75, 0.2)',
    label: 'Best Move',
  },
  excellent: {
    emoji: '✓',
    color: '#96bc4b',
    bgColor: 'rgba(150, 188, 75, 0.2)',
    label: 'Excellent',
  },
  good: {
    emoji: '',
    color: '#a0a0a0',
    bgColor: 'transparent',
    label: '',
  },
  inaccuracy: {
    emoji: '?!',
    color: '#f0c15c',
    bgColor: 'rgba(240, 193, 92, 0.2)',
    label: 'Inaccuracy',
  },
  mistake: {
    emoji: '?',
    color: '#e6912c',
    bgColor: 'rgba(230, 145, 44, 0.2)',
    label: 'Mistake',
  },
  blunder: {
    emoji: '??',
    color: '#ca3431',
    bgColor: 'rgba(202, 52, 49, 0.2)',
    label: 'Blunder',
  },
  book: {
    emoji: '📖',
    color: '#a0a0a0',
    bgColor: 'rgba(160, 160, 160, 0.1)',
    label: 'Book Move',
  },
};

const sizeClasses = {
  sm: 'text-xs px-1 py-0.5',
  md: 'text-sm px-1.5 py-0.5',
  lg: 'text-base px-2 py-1',
};

export function MoveAnnotation({ classification, size = 'md', showLabel = false }: MoveAnnotationProps) {
  const style = annotationStyles[classification];

  // Don't render anything for 'good' moves (no annotation)
  if (classification === 'good' || !style.emoji) {
    return null;
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded font-bold ${sizeClasses[size]}`}
      style={{
        color: style.color,
        backgroundColor: style.bgColor,
      }}
    >
      <span>{style.emoji}</span>
      {showLabel && style.label && (
        <span className="font-medium">{style.label}</span>
      )}
    </span>
  );
}

// Component for board overlay (circle with emoji)
export function MoveAnnotationBadge({ classification }: { classification: MoveClassification }) {
  const style = annotationStyles[classification];

  if (classification === 'good' || !style.emoji) {
    return null;
  }

  return (
    <div
      className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-lg animate-in zoom-in duration-200"
      style={{
        backgroundColor: style.color,
        color: 'white',
      }}
    >
      {style.emoji}
    </div>
  );
}

// Export styles for use in other components
export { annotationStyles };
