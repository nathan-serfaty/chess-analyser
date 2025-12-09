'use client';

import { useState } from 'react';
import { PasteInput } from '@/components/import/PasteInput';
import { FileUpload } from '@/components/import/FileUpload';
import { ChessComImporter } from '@/components/import/ChessComImporter';
import { LichessImporter } from '@/components/import/LichessImporter';

type Tab = 'paste' | 'file' | 'chesscom' | 'lichess';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<Tab>('paste');

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'paste', label: 'Paste PGN', icon: '📋' },
    { id: 'file', label: 'File', icon: '📁' },
    { id: 'chesscom', label: 'Chess.com', icon: '♟' },
    { id: 'lichess', label: 'Lichess', icon: '🐴' },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Analyze your chess games</h2>
        <p className="text-zinc-400">
          Import a game and get a complete analysis with Stockfish and AI explanations
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex-1 py-3 px-4 rounded-lg font-medium transition-colors
              ${activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'
              }
            `}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700">
        {activeTab === 'paste' && <PasteInput />}
        {activeTab === 'file' && <FileUpload />}
        {activeTab === 'chesscom' && <ChessComImporter />}
        {activeTab === 'lichess' && <LichessImporter />}
      </div>

      {/* Features */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-zinc-800/30 rounded-lg p-6 border border-zinc-700/50">
          <div className="text-3xl mb-3">🔍</div>
          <h3 className="font-semibold mb-2">Stockfish Analysis</h3>
          <p className="text-sm text-zinc-400">
            Deep analysis of every move with the most powerful chess engine
          </p>
        </div>
        <div className="bg-zinc-800/30 rounded-lg p-6 border border-zinc-700/50">
          <div className="text-3xl mb-3">🤖</div>
          <h3 className="font-semibold mb-2">AI Explanations</h3>
          <p className="text-sm text-zinc-400">
            GPT-4 explains why each move is good or bad
          </p>
        </div>
        <div className="bg-zinc-800/30 rounded-lg p-6 border border-zinc-700/50">
          <div className="text-3xl mb-3">📊</div>
          <h3 className="font-semibold mb-2">Detailed Report</h3>
          <p className="text-sm text-zinc-400">
            Accuracy charts and move classification
          </p>
        </div>
      </div>
    </div>
  );
}
