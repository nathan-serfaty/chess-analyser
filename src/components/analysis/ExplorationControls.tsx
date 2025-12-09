'use client';

import { useGameStore } from '@/stores/gameStore';
import type { Evaluation } from '@/types/chess';

interface VariantControlsProps {
  currentEvaluation?: Evaluation;
}

export function VariantControls({ currentEvaluation }: VariantControlsProps) {
  const {
    isInVariant,
    goBack,
    goToMainLine,
    getVariantPath,
    playMoveSan,
  } = useGameStore();

  const path = getVariantPath();
  const canGoBack = isInVariant && path.length > 1;

  const handlePlayBestMove = () => {
    if (currentEvaluation?.bestMove) {
      playMoveSan(currentEvaluation.bestMove);
    }
  };

  return (
    <div className="flex gap-2">
      {isInVariant && (
        <>
          <button
            onClick={goToMainLine}
            className="bg-zinc-700 hover:bg-zinc-600 px-3 py-2 rounded text-sm transition-colors"
          >
            ↩ Retour partie
          </button>
          <button
            onClick={goBack}
            disabled={!canGoBack}
            className="bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 rounded text-sm transition-colors"
          >
            ←
          </button>
        </>
      )}
      {currentEvaluation?.bestMove && (
        <button
          onClick={handlePlayBestMove}
          className="flex-1 bg-green-600 hover:bg-green-700 px-3 py-2 rounded text-sm font-medium transition-colors"
        >
          ▶ {currentEvaluation.bestMove}
        </button>
      )}
    </div>
  );
}
