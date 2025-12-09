'use client';

import { useGameStore } from '@/stores/gameStore';
import { MoveClassification } from '@/types/chess';

const classificationColors: Record<MoveClassification, string> = {
  brilliant: 'text-cyan-400 bg-cyan-400/20',
  great: 'text-blue-400 bg-blue-400/20',
  best: 'text-green-400 bg-green-400/20',
  excellent: 'text-green-300 bg-green-300/20',
  good: 'text-green-200 bg-green-200/10',
  inaccuracy: 'text-yellow-400 bg-yellow-400/20',
  mistake: 'text-orange-400 bg-orange-400/20',
  blunder: 'text-red-500 bg-red-500/20',
  book: 'text-zinc-400 bg-zinc-400/10',
};

const classificationSymbols: Record<MoveClassification, string> = {
  brilliant: '!!',
  great: '!',
  best: '★',
  excellent: '',
  good: '',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
  book: '📖',
};

interface MoveListProps {
  compact?: boolean;
}

export function MoveList({ compact = false }: MoveListProps) {
  const { moves, currentMoveIndex, goToMove, getClassification, evaluations } = useGameStore();

  // Group moves into pairs (white, black)
  const movePairs: { moveNumber: number; white?: typeof moves[0] & { index: number }; black?: typeof moves[0] & { index: number } }[] = [];

  for (let i = 0; i < moves.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    movePairs.push({
      moveNumber,
      white: moves[i] ? { ...moves[i], index: i } : undefined,
      black: moves[i + 1] ? { ...moves[i + 1], index: i + 1 } : undefined,
    });
  }

  return (
    <div className={`bg-zinc-800 rounded-lg h-full overflow-y-auto ${compact ? 'p-2' : 'p-3'}`}>
      {!compact && <h3 className="text-sm font-semibold text-zinc-400 mb-2">Coups</h3>}
      <div className={compact ? 'flex flex-wrap gap-1' : 'space-y-1'}>
        {movePairs.map((pair) => (
          <div key={pair.moveNumber} className={`flex gap-1 ${compact ? 'text-xs' : 'gap-2 text-sm'}`}>
            <span className={`text-zinc-500 text-right ${compact ? 'w-5' : 'w-8'}`}>{pair.moveNumber}.</span>
            {pair.white && (
              <MoveButton
                move={pair.white}
                isActive={currentMoveIndex === pair.white.index + 1}
                onClick={() => goToMove(pair.white!.index + 1)}
                classification={evaluations.size > 0 ? getClassification(pair.white.index + 1) : 'book'}
                compact={compact}
              />
            )}
            {pair.black && (
              <MoveButton
                move={pair.black}
                isActive={currentMoveIndex === pair.black.index + 1}
                onClick={() => goToMove(pair.black!.index + 1)}
                classification={evaluations.size > 0 ? getClassification(pair.black.index + 1) : 'book'}
                compact={compact}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

interface MoveButtonProps {
  move: { san: string; index: number };
  isActive: boolean;
  onClick: () => void;
  classification: MoveClassification;
  compact?: boolean;
}

function MoveButton({ move, isActive, onClick, classification, compact = false }: MoveButtonProps) {
  const colorClass = classificationColors[classification];
  const symbol = classificationSymbols[classification];

  return (
    <button
      onClick={onClick}
      className={`
        rounded transition-all text-left
        ${compact ? 'px-1 py-0 min-w-[40px]' : 'px-2 py-0.5 min-w-[60px]'}
        ${isActive ? 'ring-2 ring-blue-500' : ''}
        ${colorClass}
        hover:brightness-110
      `}
    >
      {move.san}
      {symbol && !compact && <span className="ml-1 text-xs">{symbol}</span>}
    </button>
  );
}
