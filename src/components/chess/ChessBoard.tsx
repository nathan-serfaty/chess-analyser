'use client';

import { Chessboard } from 'react-chessboard';
import { useGameStore } from '@/stores/gameStore';
import { useMemo, useCallback, useState } from 'react';
import { Chess } from 'chess.js';
import type { Square } from 'react-chessboard/dist/chessboard/types';
import type { MoveClassification } from '@/types/chess';
import { annotationStyles } from './MoveAnnotation';

interface Arrow {
  from: string;
  to: string;
  color?: string;
}

interface ChessBoardProps {
  width?: number;
  arrows?: Arrow[];
  classification?: MoveClassification;
}

export function ChessBoard({ width = 480, arrows = [], classification }: ChessBoardProps) {
  const {
    moves,
    currentMoveIndex,
    exploration,
    playMove,
    isInVariant,
    fens,
  } = useGameStore();

  const [promotionSquare, setPromotionSquare] = useState<{ from: Square; to: Square } | null>(null);

  // Get the current FEN - directly compute to ensure reactivity
  const fen = useMemo(() => {
    if (isInVariant && exploration) {
      const currentNode = exploration.nodes.get(exploration.currentNodeId);
      return currentNode?.fen || fens[currentMoveIndex] || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    }
    return fens[currentMoveIndex] || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }, [isInVariant, exploration, currentMoveIndex, fens]);

  // Get the last move for highlighting
  const lastMove = useMemo(() => {
    if (isInVariant && exploration) {
      const currentNode = exploration.nodes.get(exploration.currentNodeId);
      return currentNode?.move || null;
    }
    if (currentMoveIndex === 0 || currentMoveIndex > moves.length) return null;
    return moves[currentMoveIndex - 1] || null;
  }, [isInVariant, exploration, currentMoveIndex, moves]);

  // Highlight the last move
  const customSquareStyles = useMemo(() => {
    if (!lastMove) return {};

    return {
      [lastMove.from]: { backgroundColor: 'rgba(255, 255, 0, 0.4)' },
      [lastMove.to]: { backgroundColor: 'rgba(255, 255, 0, 0.4)' },
    };
  }, [lastMove]);

  // Convert arrows to react-chessboard format
  const customArrows = useMemo(() => {
    return arrows.map(arrow => [
      arrow.from as Square,
      arrow.to as Square,
      arrow.color || 'rgb(0, 128, 0)',
    ] as [Square, Square, string]);
  }, [arrows]);

  // Check if move requires promotion
  const checkPromotion = useCallback((sourceSquare: string, targetSquare: string): boolean => {
    const chess = new Chess(fen);
    const piece = chess.get(sourceSquare as Square);

    if (piece?.type === 'p') {
      const targetRank = targetSquare[1];
      if ((piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1')) {
        return true;
      }
    }
    return false;
  }, [fen]);

  // Handle piece drop - always allow playing moves
  const handlePieceDrop = useCallback((sourceSquare: Square, targetSquare: Square): boolean => {
    // Check if this is a promotion move
    if (checkPromotion(sourceSquare, targetSquare)) {
      setPromotionSquare({ from: sourceSquare, to: targetSquare });
      return false; // Don't make the move yet, wait for promotion selection
    }

    // Play the move
    return playMove(sourceSquare, targetSquare);
  }, [checkPromotion, playMove]);

  // Handle promotion piece selection
  const handlePromotionSelect = useCallback((piece?: string) => {
    if (!promotionSquare || !piece) {
      setPromotionSquare(null);
      return false;
    }

    const promotionPiece = piece[1]?.toLowerCase(); // e.g., 'wQ' -> 'q'
    playMove(promotionSquare.from, promotionSquare.to, promotionPiece);
    setPromotionSquare(null);
    return true;
  }, [promotionSquare, playMove]);

  // Check if a move is legal (for drag highlighting) - always allow dragging
  const isDraggablePiece = useCallback(({ piece }: { piece: string }): boolean => {
    const chess = new Chess(fen);
    const turn = chess.turn();
    const pieceColor = piece[0];

    return pieceColor === turn;
  }, [fen]);

  // Calculate badge position based on square (a1 = bottom-left)
  const badgePosition = useMemo(() => {
    if (!lastMove?.to || !classification || classification === 'good') return null;

    const file = lastMove.to.charCodeAt(0) - 'a'.charCodeAt(0); // 0-7
    const rank = parseInt(lastMove.to[1]) - 1; // 0-7

    const squareSize = width / 8;
    const left = file * squareSize + squareSize - 12; // Position en haut à droite de la case
    const top = (7 - rank) * squareSize - 4;

    return { left, top };
  }, [lastMove?.to, width, classification]);

  const annotationStyle = classification ? annotationStyles[classification] : null;

  return (
    <div className="relative">
      <Chessboard
        position={fen}
        boardWidth={width}
        arePiecesDraggable={true}
        isDraggablePiece={isDraggablePiece}
        onPieceDrop={handlePieceDrop}
        customBoardStyle={{
          borderRadius: '4px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
        }}
        customDarkSquareStyle={{ backgroundColor: '#779952' }}
        customLightSquareStyle={{ backgroundColor: '#edeed1' }}
        customSquareStyles={customSquareStyles}
        customArrows={customArrows}
        onPromotionPieceSelect={handlePromotionSelect}
        showPromotionDialog={!!promotionSquare}
        promotionToSquare={promotionSquare?.to}
      />
      {/* Annotation badge overlay */}
      {badgePosition && annotationStyle && annotationStyle.emoji && (
        <div
          className="absolute w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-lg pointer-events-none z-10"
          style={{
            left: badgePosition.left,
            top: badgePosition.top,
            backgroundColor: annotationStyle.color,
            color: 'white',
            animation: 'pop-in 0.2s ease-out',
          }}
        >
          {annotationStyle.emoji}
        </div>
      )}
      <style jsx>{`
        @keyframes pop-in {
          0% { transform: scale(0); opacity: 0; }
          70% { transform: scale(1.2); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
