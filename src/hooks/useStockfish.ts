'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { Evaluation } from '@/types/chess';

interface UseStockfishOptions {
  depth?: number;
}

export function useStockfish({ depth = 15 }: UseStockfishOptions = {}) {
  const workerRef = useRef<Worker | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const resolveRef = useRef<((eval_: Evaluation) => void) | null>(null);
  const stockfishRef = useRef<any>(null);
  const currentFenRef = useRef<string>(''); // To convert score to white's perspective

  useEffect(() => {
    let mounted = true;

    const initStockfish = async () => {
      try {
        // Load Stockfish from local files
        const script = document.createElement('script');
        script.src = '/engine/stockfish.js';
        script.async = true;

        script.onload = async () => {
          if (!mounted) return;

          try {
            // @ts-ignore - Stockfish is loaded globally
            const sf = await Stockfish();
            stockfishRef.current = sf;

            let currentDepth = 0;
            let bestMove = '';
            let score = 0;
            let mate: number | null = null;
            let pv: string[] = [];

            sf.addMessageListener((msg: string) => {
              if (msg === 'readyok') {
                setIsReady(true);
              }

              // Parse info lines
              if (msg.startsWith('info depth')) {
                const depthMatch = msg.match(/depth (\d+)/);
                const scoreMatch = msg.match(/score cp (-?\d+)/);
                const mateMatch = msg.match(/score mate (-?\d+)/);
                const pvMatch = msg.match(/ pv (.+)/);

                if (depthMatch) currentDepth = parseInt(depthMatch[1]);
                if (scoreMatch) {
                  score = parseInt(scoreMatch[1]);
                  mate = null;
                }
                if (mateMatch) {
                  mate = parseInt(mateMatch[1]);
                  score = mate > 0 ? 10000 : -10000;
                }
                if (pvMatch) pv = pvMatch[1].split(' ');
              }

              // Parse bestmove
              if (msg.startsWith('bestmove')) {
                const moveMatch = msg.match(/bestmove (\S+)/);
                if (moveMatch) bestMove = moveMatch[1];

                // Convert score to white's perspective
                // Stockfish returns score from side-to-move's perspective
                const isWhiteToMove = currentFenRef.current.split(' ')[1] === 'w';
                const whiteScore = isWhiteToMove ? score : -score;
                const whiteMate = mate !== null ? (isWhiteToMove ? mate : -mate) : null;

                const evaluation: Evaluation = {
                  score: whiteScore,
                  mate: whiteMate,
                  depth: currentDepth,
                  bestMove,
                  pv,
                };

                setEvaluation(evaluation);
                setIsAnalyzing(false);

                if (resolveRef.current) {
                  resolveRef.current(evaluation);
                  resolveRef.current = null;
                }
              }
            });

            sf.postMessage('uci');
            sf.postMessage('isready');
          } catch (err) {
            console.error('Failed to initialize Stockfish:', err);
          }
        };

        script.onerror = () => {
          console.error('Failed to load Stockfish script');
        };

        document.head.appendChild(script);
      } catch (err) {
        console.error('Stockfish init error:', err);
      }
    };

    initStockfish();

    return () => {
      mounted = false;
      if (stockfishRef.current) {
        stockfishRef.current.postMessage('quit');
      }
    };
  }, []);

  const analyze = useCallback((fen: string): Promise<Evaluation> => {
    return new Promise((resolve) => {
      if (!stockfishRef.current || !isReady) {
        resolve({
          score: 0,
          mate: null,
          depth: 0,
          bestMove: '',
          pv: [],
        });
        return;
      }

      // Store FEN to convert score to white's perspective
      currentFenRef.current = fen;
      resolveRef.current = resolve;
      setIsAnalyzing(true);

      stockfishRef.current.postMessage('stop');
      stockfishRef.current.postMessage('ucinewgame');
      stockfishRef.current.postMessage(`position fen ${fen}`);
      stockfishRef.current.postMessage(`go depth ${depth}`);
    });
  }, [isReady, depth]);

  const stop = useCallback(() => {
    if (stockfishRef.current) {
      stockfishRef.current.postMessage('stop');
      setIsAnalyzing(false);
    }
  }, []);

  return {
    isReady,
    isAnalyzing,
    evaluation,
    analyze,
    stop,
  };
}
