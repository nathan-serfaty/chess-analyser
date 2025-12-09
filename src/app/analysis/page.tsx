'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ChessBoard } from '@/components/chess/ChessBoard';
import { EvaluationBar } from '@/components/chess/EvaluationBar';
import { MoveAnnotation } from '@/components/chess/MoveAnnotation';
import { VariantLines } from '@/components/analysis/VariantLines';
import { AIExplanation } from '@/components/analysis/AIExplanation';
import { useGameStore } from '@/stores/gameStore';
import { useStockfish } from '@/hooks/useStockfish';
import type { Evaluation } from '@/types/chess';
import { Chess } from 'chess.js';

export default function AnalysisPage() {
  const router = useRouter();
  const {
    pgn,
    headers,
    fens,
    moves,
    currentMoveIndex,
    evaluations,
    setEvaluation,
    isInVariant,
    exploration,
    getActiveFen,
    getCurrentNode,
    setVariantEvaluation,
    getClassification,
    nextMove,
    prevMove,
    goToStart,
    goToEnd,
    goBack,
    goToMainLine,
  } = useGameStore();

  const stockfish = useStockfish({ depth: 20 });
  const [currentEvaluation, setCurrentEvaluation] = useState<Evaluation | undefined>();
  const [variantEvaluation, setVariantEvaluationState] = useState<Evaluation | undefined>();
  const [isAnalyzingCurrent, setIsAnalyzingCurrent] = useState(false);
  const lastAnalyzedIndex = useRef<number>(-1);
  const lastAnalyzedNodeId = useRef<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Redirect if no game loaded
  useEffect(() => {
    if (!pgn) {
      router.push('/');
    }
  }, [pgn, router]);

  // Analyze current position on main line
  useEffect(() => {
    if (!stockfish.isReady || fens.length <= 1 || isInVariant) return;

    const cachedEval = evaluations.get(currentMoveIndex);
    if (cachedEval) {
      setCurrentEvaluation(cachedEval);
      return;
    }

    if (lastAnalyzedIndex.current === currentMoveIndex) return;

    const analyzeCurrentPosition = async () => {
      setIsAnalyzingCurrent(true);
      lastAnalyzedIndex.current = currentMoveIndex;

      const evaluation = await stockfish.analyze(fens[currentMoveIndex]);
      setEvaluation(currentMoveIndex, evaluation);
      setCurrentEvaluation(evaluation);

      setIsAnalyzingCurrent(false);
    };

    analyzeCurrentPosition();
  }, [stockfish.isReady, currentMoveIndex, fens, evaluations, setEvaluation, stockfish, isInVariant]);

  // Analyze current position when in variant
  useEffect(() => {
    if (!stockfish.isReady || !isInVariant || !exploration) return;

    const currentNode = getCurrentNode();
    if (!currentNode) return;

    if (currentNode.evaluation) {
      setVariantEvaluationState(currentNode.evaluation);
      return;
    }

    if (lastAnalyzedNodeId.current === currentNode.id) return;

    const analyzeVariantPosition = async () => {
      setIsAnalyzingCurrent(true);
      lastAnalyzedNodeId.current = currentNode.id;

      const evaluation = await stockfish.analyze(currentNode.fen);
      setVariantEvaluation(currentNode.id, evaluation);
      setVariantEvaluationState(evaluation);

      setIsAnalyzingCurrent(false);
    };

    analyzeVariantPosition();
  }, [stockfish.isReady, isInVariant, exploration?.currentNodeId, getCurrentNode, setVariantEvaluation, stockfish, exploration]);

  // Update current evaluation when cache changes
  useEffect(() => {
    if (isInVariant) return;
    const eval_ = evaluations.get(currentMoveIndex);
    if (eval_) setCurrentEvaluation(eval_);
  }, [currentMoveIndex, evaluations, isInVariant]);

  // Update variant evaluation when node changes
  useEffect(() => {
    if (!isInVariant) return;
    const currentNode = getCurrentNode();
    if (currentNode?.evaluation) {
      setVariantEvaluationState(currentNode.evaluation);
    } else {
      setVariantEvaluationState(undefined);
    }
  }, [isInVariant, exploration?.currentNodeId, getCurrentNode]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (isInVariant) goBack();
        else prevMove();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!isInVariant) nextMove();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (isInVariant) goToMainLine();
        else goToStart();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!isInVariant) goToEnd();
      } else if (e.key === 'Escape' && isInVariant) {
        e.preventDefault();
        goToMainLine();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInVariant, nextMove, prevMove, goToStart, goToEnd, goBack, goToMainLine]);

  const displayEvaluation = isInVariant ? variantEvaluation : currentEvaluation;

  // Get current move classification (only for main line)
  const currentClassification = useMemo(() => {
    if (isInVariant || currentMoveIndex === 0 || evaluations.size === 0) return 'book';
    return getClassification(currentMoveIndex);
  }, [isInVariant, currentMoveIndex, evaluations.size, getClassification]);

  // Get current move info
  const currentMove = currentMoveIndex > 0 ? moves[currentMoveIndex - 1] : null;

  // Calculate arrows for the best move
  const arrows = useMemo(() => {
    if (!displayEvaluation?.bestMove) return [];

    const currentFen = getActiveFen();
    if (!currentFen) return [];

    try {
      const chess = new Chess(currentFen);
      const move = chess.move(displayEvaluation.bestMove);
      if (move) {
        return [{
          from: move.from,
          to: move.to,
          color: 'rgba(0, 200, 80, 0.8)',
        }];
      }
    } catch {
      if (displayEvaluation.bestMove.length >= 4) {
        return [{
          from: displayEvaluation.bestMove.slice(0, 2),
          to: displayEvaluation.bestMove.slice(2, 4),
          color: 'rgba(0, 200, 80, 0.8)',
        }];
      }
    }

    return [];
  }, [displayEvaluation?.bestMove, getActiveFen]);

  // Get current FEN for components
  const currentFen = getActiveFen();

  if (!pgn) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const boardSize = Math.min(560, typeof window !== 'undefined' ? window.innerHeight - 200 : 560);

  return (
    <div ref={containerRef} className="h-[calc(100vh-80px)] flex">
      {/* Left: Board with eval bar */}
      <div className="flex items-start gap-2 p-4">
        <EvaluationBar height={boardSize} evaluation={displayEvaluation} />
        <div>
          <ChessBoard width={boardSize} arrows={arrows} classification={currentClassification} />
          {/* Navigation buttons */}
          <div className="flex justify-center gap-1 mt-3">
            <button onClick={goToStart} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-lg">⏮</button>
            <button onClick={isInVariant ? goBack : prevMove} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-lg">◀</button>
            <button onClick={nextMove} disabled={isInVariant} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-lg disabled:opacity-30">▶</button>
            <button onClick={goToEnd} disabled={isInVariant} className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-lg disabled:opacity-30">⏭</button>
            {isInVariant && (
              <button onClick={goToMainLine} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-sm ml-2">↩ Back</button>
            )}
          </div>
          {/* Status */}
          {isAnalyzingCurrent && (
            <div className="mt-2 flex items-center justify-center gap-2 text-sm text-zinc-400">
              <span className="animate-spin w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full" />
              Analyzing...
            </div>
          )}
          {!stockfish.isReady && (
            <div className="mt-2 flex items-center justify-center gap-2 text-sm text-yellow-400">
              Loading Stockfish...
            </div>
          )}
        </div>
      </div>

      {/* Right: Analysis panel */}
      <div className="flex-1 flex flex-col min-w-[320px] max-w-[450px] border-l border-zinc-800 overflow-hidden">
        {/* Header */}
        <div className="p-3 border-b border-zinc-800 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-semibold text-sm">
                {headers.White || '?'} vs {headers.Black || '?'}
                {headers.Result && <span className="text-zinc-500 ml-2">{headers.Result}</span>}
              </h1>
              {headers.Opening && <p className="text-xs text-zinc-500">{headers.Opening}</p>}
            </div>
            <button
              onClick={() => router.push('/')}
              className="text-xs text-zinc-500 hover:text-white"
            >
              ← Back
            </button>
          </div>
        </div>

        {/* Current move annotation */}
        {currentMove && currentClassification !== 'good' && !isInVariant && (
          <div className="px-3 py-2 border-b border-zinc-800 flex items-center gap-2 flex-shrink-0">
            <MoveAnnotation classification={currentClassification} size="lg" showLabel />
            <span className="text-sm text-zinc-400">
              {Math.ceil(currentMoveIndex / 2)}.{currentMoveIndex % 2 === 1 ? '' : '..'} {currentMove.san}
            </span>
          </div>
        )}

        {/* Analysis content - scrollable */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Stockfish variant lines */}
          {displayEvaluation ? (
            <VariantLines
              evaluation={displayEvaluation}
              currentFen={currentFen}
              headers={headers}
            />
          ) : (
            <div className="bg-zinc-800 rounded-lg p-4">
              <div className="flex items-center gap-2 text-zinc-400 text-sm">
                <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full" />
                Analyzing...
              </div>
            </div>
          )}

          {/* AI Explanation */}
          <AIExplanation currentEvaluation={displayEvaluation} />
        </div>
      </div>
    </div>
  );
}
