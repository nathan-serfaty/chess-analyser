'use client';

import { useState, useCallback } from 'react';
import type { Evaluation, GameHeaders } from '@/types/chess';

interface ExplainContext {
  fen: string;
  move: string;
  previousMoves: string[];
  evaluation: Evaluation;
  playerColor: 'w' | 'b';
  bestMove: string;
  headers?: GameHeaders;
  isExplorationMode?: boolean;
  explorationLine?: string;
}

export function useExplanation() {
  const [explanation, setExplanation] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const explainMove = useCallback(async (context: ExplainContext): Promise<string> => {
    setIsLoading(true);
    setError(null);
    setExplanation('');

    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(context),
      });

      if (!response.ok) {
        throw new Error('Erreur API');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Pas de stream');

      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        // Parse SSE data
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('0:')) {
            // Text chunk
            try {
              const text = JSON.parse(line.slice(2));
              fullText += text;
              setExplanation(fullText);
            } catch {
              // Ignore parse errors
            }
          }
        }
      }

      return fullText;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(message);
      return '';
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setExplanation('');
    setError(null);
  }, []);

  return {
    explanation,
    isLoading,
    error,
    explainMove,
    reset,
  };
}
