'use client';

import { useGameStore } from '@/stores/gameStore';
import { useEffect } from 'react';

export function NavigationControls() {
  const {
    currentMoveIndex,
    fens,
    goToStart,
    goToEnd,
    nextMove,
    prevMove,
    isInVariant,
    goBack,
    goToMainLine,
    getVariantPath,
  } = useGameStore();

  const totalMoves = fens.length - 1;
  const variantPath = getVariantPath();
  const canGoBackInVariant = isInVariant && variantPath.length > 1;

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (isInVariant) {
          goBack();
        } else {
          prevMove();
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!isInVariant) {
          nextMove();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (isInVariant) {
          goToMainLine();
        } else {
          goToStart();
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isInVariant) {
          goToEnd();
        }
      } else if (e.key === 'Escape' && isInVariant) {
        e.preventDefault();
        goToMainLine();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInVariant, nextMove, prevMove, goToStart, goToEnd, goBack, goToMainLine]);

  const buttonClass = `
    px-4 py-2 rounded bg-zinc-700 hover:bg-zinc-600
    disabled:opacity-50 disabled:cursor-not-allowed
    transition-colors font-medium
  `;

  // When in a variant, show variant navigation
  if (isInVariant) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex gap-2 justify-center">
          <button
            onClick={goToMainLine}
            className={buttonClass}
            title="Retour à la ligne principale (Esc)"
          >
            ⏮
          </button>
          <button
            onClick={goBack}
            disabled={!canGoBackInVariant}
            className={buttonClass}
            title="Retour (←)"
          >
            ◀
          </button>
        </div>
        <div className="text-center text-sm text-blue-400">
          Variante: {variantPath.length - 1} coup{variantPath.length > 2 ? 's' : ''}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 justify-center">
        <button
          onClick={goToStart}
          disabled={currentMoveIndex === 0}
          className={buttonClass}
          title="Début (↑)"
        >
          ⏮
        </button>
        <button
          onClick={prevMove}
          disabled={currentMoveIndex === 0}
          className={buttonClass}
          title="Précédent (←)"
        >
          ◀
        </button>
        <button
          onClick={nextMove}
          disabled={currentMoveIndex >= totalMoves}
          className={buttonClass}
          title="Suivant (→)"
        >
          ▶
        </button>
        <button
          onClick={goToEnd}
          disabled={currentMoveIndex >= totalMoves}
          className={buttonClass}
          title="Fin (↓)"
        >
          ⏭
        </button>
      </div>
      <div className="text-center text-sm text-zinc-400">
        Coup {currentMoveIndex} / {totalMoves}
      </div>
    </div>
  );
}
