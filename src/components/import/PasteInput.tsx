'use client';

import { useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { useRouter } from 'next/navigation';

export function PasteInput() {
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { loadPGN } = useGameStore();
  const router = useRouter();

  const handleAnalyze = () => {
    if (!pgn.trim()) {
      setError('Please paste a PGN');
      return;
    }

    const success = loadPGN(pgn);
    if (success) {
      setError(null);
      router.push('/analysis');
    } else {
      setError('Invalid PGN. Please check the format.');
    }
  };

  const examplePGN = `[Event "Example Game"]
[Site "Chess.com"]
[Date "2024.01.15"]
[White "Player1"]
[Black "Player2"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 1-0`;

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-300 mb-2">
          Paste your PGN here
        </label>
        <textarea
          value={pgn}
          onChange={(e) => {
            setPgn(e.target.value);
            setError(null);
          }}
          placeholder={examplePGN}
          className="w-full h-64 bg-zinc-800 border border-zinc-700 rounded-lg p-4 text-sm font-mono
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     placeholder:text-zinc-600"
        />
      </div>

      {error && (
        <div className="text-red-400 text-sm bg-red-400/10 px-4 py-2 rounded">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={handleAnalyze}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg
                     transition-colors"
        >
          Analyze game
        </button>
        <button
          onClick={() => setPgn(examplePGN)}
          className="bg-zinc-700 hover:bg-zinc-600 text-white font-medium py-3 px-6 rounded-lg
                     transition-colors"
        >
          Example
        </button>
      </div>
    </div>
  );
}
