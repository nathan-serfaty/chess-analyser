import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';

export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    const {
      fen,
      move,
      previousMoves,
      evaluation,
      playerColor,
      bestMove,
      headers,
      isExplorationMode,
      explorationLine,
    } = await req.json();

    const scoreText = evaluation.mate !== null
      ? `Mate in ${Math.abs(evaluation.mate)} (${evaluation.mate > 0 ? 'for White' : 'for Black'})`
      : `${(evaluation.score / 100).toFixed(2)} (${evaluation.score > 0 ? 'White advantage' : evaluation.score < 0 ? 'Black advantage' : 'equal'})`;

    let prompt: string;

    if (isExplorationMode) {
      // Exploration mode: analyze the explored line
      prompt = `You are an expert chess coach. The user is exploring variations to understand the possibilities in this position.

Original game context:
- White: ${headers?.White || 'Unknown'}
- Black: ${headers?.Black || 'Unknown'}
- Opening: ${headers?.Opening || headers?.ECO || 'Not specified'}

**EXPLORATION MODE ACTIVE**

Current position (FEN): ${fen}
Explored line: ${explorationLine || move || 'Starting position'}
Side to move: ${playerColor === 'w' ? 'White' : 'Black'}
Stockfish evaluation: ${scoreText}
Best move suggested: ${bestMove}

Analyze this position in exploration mode. Structure your response as follows:

**Position evaluation**: Describe who has the advantage and why (1-2 sentences)

**Suggested plan**: Explain the main ideas for the side to move. What plans should be followed?

**Moves to consider**: The best move is ${bestMove}. Explain why it's a good continuation and what alternatives exist.

**Pitfalls to avoid**: Are there any typical mistakes to avoid in this position?

Be educational and help the user understand the ideas in this position. Maximum 200 words.`;
    } else {
      // Normal mode: analyze the played move
      prompt = `You are an expert chess coach. Analyze this move from a chess game.

Game context:
- White: ${headers?.White || 'Unknown'}
- Black: ${headers?.Black || 'Unknown'}
- Opening: ${headers?.Opening || headers?.ECO || 'Not specified'}

Current position (FEN): ${fen}
Move played: ${move}
Player: ${playerColor === 'w' ? 'White' : 'Black'}
Stockfish evaluation: ${scoreText}
Best move according to Stockfish: ${bestMove}

Recent move history: ${previousMoves?.slice(-10).join(' ') || 'Opening'}

Explain this move in an educational way. Structure your response as follows:

**Move intention**: Explain what the probable goal of this move was (1-2 sentences)

**Analysis**: ${move === bestMove ? 'This is the best move. Explain why.' : `The best move was ${bestMove}. Explain the difference and why ${bestMove} is better.`}

**Key concepts**: Mention the tactical or strategic concepts at play (pin, fork, center control, development, etc.)

Be concise but instructive. Maximum 150 words.`;
    }

    const result = await streamText({
      model: openai('gpt-4o-mini'),
      prompt,
      maxTokens: 500,
      temperature: 0.7,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error('OpenAI API error:', error);
    return new Response(
      JSON.stringify({ error: 'Error during AI analysis' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
