import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get('username');

  if (!username) {
    return NextResponse.json({ error: 'Username requis' }, { status: 400 });
  }

  try {
    const params = new URLSearchParams({
      max: '20',
      pgnInJson: 'true',
      clocks: 'true',
      opening: 'true',
    });

    const response = await fetch(
      `https://lichess.org/api/games/user/${username}?${params}`,
      {
        headers: {
          'Accept': 'application/x-ndjson',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
      }
      throw new Error('Erreur API Lichess');
    }

    const text = await response.text();
    const games = text
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return NextResponse.json({ games });
  } catch (error) {
    console.error('Lichess API error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des parties' },
      { status: 500 }
    );
  }
}
