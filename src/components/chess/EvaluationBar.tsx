'use client';

import { useGameStore } from '@/stores/gameStore';
import { useMemo } from 'react';
import type { Evaluation } from '@/types/chess';

interface EvaluationBarProps {
  height?: number;
  evaluation?: Evaluation;
}

export function EvaluationBar({ height = 560, evaluation: propEvaluation }: EvaluationBarProps) {
  const { currentMoveIndex, evaluations } = useGameStore();

  // Use prop evaluation if provided, otherwise fall back to store
  const evaluation = propEvaluation ?? evaluations.get(currentMoveIndex);

  const { whitePercent, displayText } = useMemo(() => {
    if (!evaluation) {
      return { whitePercent: 50, displayText: '0.0' };
    }

    if (evaluation.mate !== null) {
      const isMateForWhite = evaluation.mate > 0;
      return {
        whitePercent: isMateForWhite ? 95 : 5,
        displayText: `M${evaluation.mate > 0 ? '' : '-'}${Math.abs(evaluation.mate)}`,
      };
    }

    // Convert centipawns to display value
    const score = evaluation.score / 100;
    const displayText = score >= 0 ? `+${score.toFixed(1)}` : score.toFixed(1);

    // Lichess winning chances formula (more accurate)
    // Source: https://lichess.org/page/accuracy
    const winChance = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * evaluation.score)) - 1);
    const whitePercent = Math.max(5, Math.min(95, winChance));

    return { whitePercent, displayText };
  }, [evaluation]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="w-8 bg-white rounded overflow-hidden relative"
        style={{ height: `${height}px` }}
      >
        {/* Black portion */}
        <div
          className="absolute top-0 left-0 right-0 bg-zinc-800 transition-all duration-300"
          style={{ height: `${100 - whitePercent}%` }}
        />
        {/* Score display */}
        <div
          className={`
            absolute left-1/2 -translate-x-1/2 text-xs font-bold px-1 rounded
            ${whitePercent > 50 ? 'bottom-2 text-zinc-800' : 'top-2 text-white'}
          `}
        >
          {displayText}
        </div>
      </div>
      {evaluation && (
        <div className="text-xs text-zinc-500">
          d{evaluation.depth}
        </div>
      )}
    </div>
  );
}
