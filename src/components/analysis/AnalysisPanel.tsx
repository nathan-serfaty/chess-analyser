'use client';

import { useGameStore } from '@/stores/gameStore';
import { AIExplanation } from './AIExplanation';
import { VariantLines } from './VariantLines';
import { VariantControls } from './ExplorationControls';
import type { Evaluation, MoveClassification } from '@/types/chess';

interface AnalysisPanelProps {
  currentEvaluation?: Evaluation;
}

const classificationLabels: Record<MoveClassification, { label: string; color: string }> = {
  brilliant: { label: 'Brillant', color: 'text-cyan-400' },
  great: { label: 'Excellent', color: 'text-blue-400' },
  best: { label: 'Meilleur coup', color: 'text-green-400' },
  excellent: { label: 'Très bon', color: 'text-green-300' },
  good: { label: 'Bon', color: 'text-green-200' },
  inaccuracy: { label: 'Imprécision', color: 'text-yellow-400' },
  mistake: { label: 'Erreur', color: 'text-orange-400' },
  blunder: { label: 'Gaffe', color: 'text-red-500' },
  book: { label: 'Théorie', color: 'text-zinc-400' },
};

export function AnalysisPanel({ currentEvaluation }: AnalysisPanelProps) {
  const {
    moves,
    currentMoveIndex,
    getClassification,
    evaluations,
    getActiveFen,
    headers,
    isInVariant,
    getCurrentNode,
  } = useGameStore();

  // Get current position info based on mode
  const currentMove = isInVariant
    ? getCurrentNode()?.move || null
    : (currentMoveIndex > 0 ? moves[currentMoveIndex - 1] : null);

  const classification = evaluations.size > 0 && !isInVariant
    ? getClassification(currentMoveIndex)
    : 'book';
  const classificationInfo = classificationLabels[classification];

  // Use appropriate FEN
  const currentFen = getActiveFen();

  // Get variant node evaluation if in variant
  const displayEvaluation = isInVariant
    ? (getCurrentNode()?.evaluation || currentEvaluation)
    : currentEvaluation;

  return (
    <div className="space-y-4">
      {/* Variant controls - shows "play best move" or variant navigation */}
      <VariantControls currentEvaluation={displayEvaluation} />

      {/* Current move/position info */}
      <div className="bg-zinc-800 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-zinc-400 mb-3">Coup actuel</h3>

        {currentMove ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold">{currentMove.san}</span>
              {!isInVariant && (
                <span className={`text-sm font-medium ${classificationInfo.color}`}>
                  {classificationInfo.label}
                </span>
              )}
              {displayEvaluation && (
                <span className="text-sm font-medium text-zinc-400">
                  {displayEvaluation.mate !== null
                    ? `M${Math.abs(displayEvaluation.mate)}`
                    : `${displayEvaluation.score >= 0 ? '+' : ''}${(displayEvaluation.score / 100).toFixed(1)}`
                  }
                </span>
              )}
            </div>

            <div className="text-sm text-zinc-400">
              {currentMove.color === 'w' ? 'Blancs' : 'Noirs'}
              {!isInVariant && (
                <>
                  {' '}• Coup {Math.ceil(currentMoveIndex / 2)}
                  {currentMove.color === 'b' ? '...' : '.'}
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="text-zinc-500">
            Position initiale
          </p>
        )}
      </div>

      {/* Stockfish evaluation with variants */}
      {displayEvaluation ? (
        <VariantLines
          evaluation={displayEvaluation}
          currentFen={currentFen}
          headers={headers}
        />
      ) : (
        <div className="bg-zinc-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-zinc-400 mb-3">Évaluation Stockfish</h3>
          <div className="flex items-center gap-2 text-zinc-400 text-sm">
            <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
            Analyse en cours...
          </div>
        </div>
      )}

      {/* AI Explanation */}
      <AIExplanation currentEvaluation={displayEvaluation} />
    </div>
  );
}
