'use client';

import { useGameStore } from '@/stores/gameStore';
import { useExplanation } from '@/hooks/useExplanation';
import { useCallback, useEffect, useState } from 'react';
import type { Evaluation } from '@/types/chess';

interface AIExplanationProps {
  currentEvaluation?: Evaluation;
}

export function AIExplanation({ currentEvaluation }: AIExplanationProps) {
  const {
    moves,
    currentMoveIndex,
    headers,
    explanations,
    setExplanation: saveExplanation,
    isInVariant,
    getActiveFen,
    getVariantPath,
    getCurrentNode,
  } = useGameStore();
  const { explanation, isLoading, error, explainMove, reset } = useExplanation();
  const [hasRequested, setHasRequested] = useState(false);

  // Check if we have a cached explanation (only when not in variant)
  const cachedExplanation = !isInVariant ? explanations.get(currentMoveIndex) : null;

  // Get variant path for context
  const variantPath = isInVariant ? getVariantPath() : [];
  const variantLine = variantPath.slice(1).map(n => n.san).filter(Boolean).join(' ');
  const currentNode = getCurrentNode();

  // Reset when move changes or variant node changes
  useEffect(() => {
    reset();
    setHasRequested(false);
  }, [currentMoveIndex, isInVariant, currentNode?.id, reset]);

  const handleExplain = useCallback(async () => {
    if (!currentEvaluation) return;

    if (isInVariant) {
      // Variant mode
      const fen = getActiveFen();

      setHasRequested(true);
      await explainMove({
        fen,
        move: currentNode?.san || '',
        previousMoves: [],
        evaluation: currentEvaluation,
        playerColor: fen.includes(' w ') ? 'w' : 'b',
        bestMove: currentEvaluation.bestMove,
        headers,
        isExplorationMode: true,
        explorationLine: variantLine,
      });
    } else {
      // Main line mode
      if (currentMoveIndex === 0) return;

      const move = moves[currentMoveIndex - 1];
      if (!move) return;

      const previousMoves = moves.slice(0, currentMoveIndex).map(m => m.san);

      setHasRequested(true);
      const result = await explainMove({
        fen: move.fen,
        move: move.san,
        previousMoves,
        evaluation: currentEvaluation,
        playerColor: move.color,
        bestMove: currentEvaluation.bestMove,
        headers,
        isExplorationMode: false,
      });

      if (result) {
        saveExplanation(currentMoveIndex, result);
      }
    }
  }, [
    currentMoveIndex,
    moves,
    currentEvaluation,
    headers,
    explainMove,
    saveExplanation,
    isInVariant,
    getActiveFen,
    currentNode,
    variantLine,
  ]);

  // Show message when at initial position
  if (!isInVariant && currentMoveIndex === 0) {
    return (
      <div className="bg-zinc-800 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-zinc-400 mb-2">AI Explanation</h3>
        <p className="text-zinc-500 text-sm">
          Navigate to a move or play a move to get an explanation.
        </p>
      </div>
    );
  }

  const displayText = cachedExplanation || explanation;

  return (
    <div className="bg-zinc-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-zinc-400">AI Explanation</h3>
        {!cachedExplanation && !hasRequested && currentEvaluation && (
          <button
            onClick={handleExplain}
            disabled={isLoading}
            className="text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1 rounded transition-colors"
          >
            {isLoading ? 'Analyzing...' : 'Explain this move'}
          </button>
        )}
      </div>

      {error && (
        <div className="text-red-400 text-sm bg-red-400/10 p-2 rounded mb-2">
          {error}
        </div>
      )}

      {isLoading && !displayText && (
        <div className="flex items-center gap-2 text-zinc-400 text-sm">
          <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
          Analyzing...
        </div>
      )}

      {displayText && (
        <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
          {displayText.split('**').map((part, i) =>
            i % 2 === 1 ? <strong key={i} className="text-blue-400">{part}</strong> : part
          )}
        </div>
      )}

      {!displayText && !isLoading && !error && hasRequested && (
        <p className="text-zinc-500 text-sm">
          Click "Explain this move" to get a detailed analysis.
        </p>
      )}

      {!hasRequested && !cachedExplanation && !currentEvaluation && (
        <p className="text-zinc-500 text-sm">
          Wait for Stockfish analysis to complete before requesting an explanation.
        </p>
      )}
    </div>
  );
}
