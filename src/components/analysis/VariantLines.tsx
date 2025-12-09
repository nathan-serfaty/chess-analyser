'use client';

import { useState, useCallback } from 'react';
import type { Evaluation, GameHeaders } from '@/types/chess';
import { useExplanation } from '@/hooks/useExplanation';
import { useGameStore } from '@/stores/gameStore';

interface VariantLinesProps {
  evaluation: Evaluation;
  currentFen: string;
  headers?: GameHeaders;
}

export function VariantLines({ evaluation, currentFen, headers }: VariantLinesProps) {
  const [showExplanation, setShowExplanation] = useState(false);
  const { explanation, isLoading, explainMove, reset } = useExplanation();

  const { playMoveSan } = useGameStore();

  const handleExplainVariant = async () => {
    if (showExplanation && explanation) {
      // Toggle off
      setShowExplanation(false);
      reset();
      return;
    }

    setShowExplanation(true);

    await explainMove({
      fen: currentFen,
      move: evaluation.bestMove,
      previousMoves: [],
      evaluation,
      playerColor: currentFen.includes(' w ') ? 'w' : 'b',
      bestMove: evaluation.bestMove,
      headers,
    });
  };

  // Play a single move from the PV
  const handlePlayMove = useCallback((move: string) => {
    playMoveSan(move);
  }, [playMoveSan]);

  // Play the entire line
  const handlePlayLine = useCallback(() => {
    if (!evaluation.pv || evaluation.pv.length === 0) return;

    // Play moves sequentially with small delays
    const playMoves = async () => {
      for (const move of evaluation.pv.slice(0, 10)) {
        await new Promise(resolve => setTimeout(resolve, 150));
        playMoveSan(move);
      }
    };

    playMoves();
  }, [evaluation.pv, playMoveSan]);

  if (!evaluation.pv || evaluation.pv.length === 0) {
    return null;
  }

  // Format the principal variation with clickable moves
  const formatPV = (pv: string[]) => {
    return pv.slice(0, 10).map((move, index) => (
      <button
        key={index}
        onClick={() => handlePlayMove(move)}
        className={`
          ${index === 0 ? 'text-green-400 font-semibold' : 'text-zinc-300'}
          ${index > 0 ? 'ml-1' : ''}
          hover:bg-zinc-700 px-1 rounded cursor-pointer transition-colors
        `}
        title={`Jouer ${move}`}
      >
        {move}
      </button>
    ));
  };

  return (
    <div className="bg-zinc-800 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-400">Variante principale</h3>
        <div className="flex gap-2">
          <button
            onClick={handlePlayLine}
            className="text-xs px-2 py-1 rounded transition-colors bg-green-600 hover:bg-green-700"
            title="Jouer toute la ligne"
          >
            ▶ Jouer la ligne
          </button>
          <button
            onClick={handleExplainVariant}
            disabled={isLoading}
            className={`
              text-xs px-3 py-1 rounded transition-colors
              ${showExplanation
                ? 'bg-purple-600 hover:bg-purple-700'
                : 'bg-blue-600 hover:bg-blue-700'
              }
              disabled:opacity-50
            `}
          >
            {isLoading ? 'Analyse...' : showExplanation ? 'Masquer' : 'Expliquer'}
          </button>
        </div>
      </div>

      {/* Best move highlight */}
      <div className="flex items-center gap-2">
        <span className="text-zinc-500 text-sm">Meilleur coup:</span>
        <button
          onClick={() => handlePlayMove(evaluation.bestMove)}
          className="bg-green-600/20 text-green-400 px-2 py-1 rounded font-mono font-bold hover:bg-green-600/40 transition-colors cursor-pointer"
          title={`Jouer ${evaluation.bestMove}`}
        >
          {evaluation.bestMove}
        </button>
        <span className="text-zinc-500 text-xs">
          ({evaluation.mate !== null
            ? `Mat en ${Math.abs(evaluation.mate)}`
            : `${evaluation.score >= 0 ? '+' : ''}${(evaluation.score / 100).toFixed(2)}`
          })
        </span>
      </div>

      {/* Principal variation */}
      <div className="bg-zinc-900/50 rounded p-3">
        <div className="text-xs text-zinc-500 mb-1">
          Ligne principale (profondeur {evaluation.depth}) - <span className="text-blue-400">cliquez pour jouer</span>:
        </div>
        <div className="font-mono text-sm flex flex-wrap gap-0.5">
          {formatPV(evaluation.pv)}
          {evaluation.pv.length > 10 && (
            <span className="text-zinc-500">...</span>
          )}
        </div>
      </div>

      {/* AI Explanation of the variant */}
      {showExplanation && (
        <div className="bg-purple-900/20 border border-purple-500/30 rounded p-3">
          <div className="text-xs text-purple-400 mb-2 font-semibold">
            Pourquoi cette variante ?
          </div>
          {isLoading ? (
            <div className="flex items-center gap-2 text-zinc-400 text-sm">
              <div className="animate-spin w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full" />
              Analyse en cours...
            </div>
          ) : explanation ? (
            <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
              {explanation.split('**').map((part, i) =>
                i % 2 === 1 ? <strong key={i} className="text-purple-400">{part}</strong> : part
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
