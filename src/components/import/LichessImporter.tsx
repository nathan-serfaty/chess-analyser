'use client';

import { useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { useRouter } from 'next/navigation';

interface LichessGame {
  id: string;
  pgn: string;
  speed: string;
  rated: boolean;
  createdAt: number;
  players: {
    white: { user?: { name: string }; rating?: number };
    black: { user?: { name: string }; rating?: number };
  };
  winner?: 'white' | 'black';
}

export function LichessImporter() {
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<LichessGame[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { loadPGN } = useGameStore();
  const router = useRouter();

  const fetchGames = async () => {
    if (!username.trim()) {
      setError('Enter a username');
      return;
    }

    setLoading(true);
    setError(null);
    setGames([]);

    try {
      const response = await fetch(`/api/lichess/games?username=${encodeURIComponent(username)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error fetching games');
      }

      setGames(data.games || []);
      if (data.games?.length === 0) {
        setError('No games found for this user');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const selectGame = (game: LichessGame) => {
    const success = loadPGN(game.pgn);
    if (success) {
      router.push('/analysis');
    } else {
      setError('Unable to load this game');
    }
  };

  const getPlayerName = (player: LichessGame['players']['white']) => {
    return player.user?.name || 'Anonymous';
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && fetchGames()}
          placeholder="Lichess username"
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2
                     focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        />
        <button
          onClick={fetchGames}
          disabled={loading}
          className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-medium
                     py-2 px-6 rounded-lg transition-colors"
        >
          {loading ? 'Loading...' : 'Search'}
        </button>
      </div>

      {error && (
        <div className="text-red-400 text-sm bg-red-400/10 px-4 py-2 rounded">
          {error}
        </div>
      )}

      {games.length > 0 && (
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          <p className="text-sm text-zinc-400">{games.length} recent games found</p>
          {games.map((game) => (
            <button
              key={game.id}
              onClick={() => selectGame(game)}
              className="w-full bg-zinc-800 hover:bg-zinc-700 rounded-lg p-3 text-left transition-colors"
            >
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-medium">
                    {getPlayerName(game.players.white)} ({game.players.white.rating || '?'})
                  </span>
                  <span className="text-zinc-400 mx-2">vs</span>
                  <span className="font-medium">
                    {getPlayerName(game.players.black)} ({game.players.black.rating || '?'})
                  </span>
                </div>
                <span className="text-zinc-500 text-sm capitalize">{game.speed}</span>
              </div>
              <div className="text-xs text-zinc-500 mt-1">
                {new Date(game.createdAt).toLocaleDateString('en-US')}
                {game.rated && <span className="ml-2 text-yellow-500">Rated</span>}
                {game.winner && (
                  <span className="ml-2">
                    {game.winner === 'white' ? 'White' : 'Black'} wins
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
