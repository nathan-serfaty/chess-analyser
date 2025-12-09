import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get('username');

  if (!username) {
    return NextResponse.json({ error: 'Username requis' }, { status: 400 });
  }

  try {
    // Get archives list
    const archivesRes = await fetch(
      `https://api.chess.com/pub/player/${username}/games/archives`,
      { headers: { 'User-Agent': 'ChessAnalysisApp/1.0' } }
    );

    if (!archivesRes.ok) {
      if (archivesRes.status === 404) {
        return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
      }
      throw new Error('Erreur API Chess.com');
    }

    const archivesData = await archivesRes.json();
    const archives: string[] = archivesData.archives || [];

    if (archives.length === 0) {
      return NextResponse.json({ games: [] });
    }

    // Get the most recent month's games
    const latestArchive = archives[archives.length - 1];
    const gamesRes = await fetch(latestArchive, {
      headers: { 'User-Agent': 'ChessAnalysisApp/1.0' }
    });

    if (!gamesRes.ok) {
      throw new Error('Erreur récupération des parties');
    }

    const gamesData = await gamesRes.json();
    const games = (gamesData.games || [])
      .slice(-20) // Last 20 games
      .reverse(); // Most recent first

    return NextResponse.json({ games });
  } catch (error) {
    console.error('Chess.com API error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des parties' },
      { status: 500 }
    );
  }
}
