'use client';

import { useCallback, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { useRouter } from 'next/navigation';

export function FileUpload() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { loadPGN } = useGameStore();
  const router = useRouter();

  const processFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.pgn')) {
      setError('Only .pgn files are accepted');
      return;
    }

    try {
      const text = await file.text();
      const success = loadPGN(text);
      if (success) {
        setError(null);
        router.push('/analysis');
      } else {
        setError('Invalid PGN in file');
      }
    } catch {
      setError('Error reading file');
    }
  }, [loadPGN, router]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  return (
    <div className="space-y-4">
      <div
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        className={`
          border-2 border-dashed rounded-lg p-8 text-center transition-colors
          ${isDragOver
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-zinc-700 hover:border-zinc-600'
          }
        `}
      >
        <div className="text-4xl mb-4">📁</div>
        <p className="text-zinc-300 mb-2">
          Drag and drop a .pgn file here
        </p>
        <p className="text-zinc-500 text-sm mb-4">or</p>
        <label className="cursor-pointer">
          <span className="bg-zinc-700 hover:bg-zinc-600 text-white font-medium py-2 px-4 rounded-lg transition-colors">
            Browse files
          </span>
          <input
            type="file"
            accept=".pgn"
            onChange={handleFileInput}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="text-red-400 text-sm bg-red-400/10 px-4 py-2 rounded">
          {error}
        </div>
      )}
    </div>
  );
}
