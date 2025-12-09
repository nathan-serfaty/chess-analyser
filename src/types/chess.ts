export interface ChessMove {
  from: string;
  to: string;
  san: string;
  fen: string;
  color: 'w' | 'b';
  piece: string;
  captured?: string;
  promotion?: string;
  flags: string;
}

export interface ParsedGame {
  pgn: string;
  headers: GameHeaders;
  moves: ChessMove[];
  fens: string[];
}

export interface GameHeaders {
  Event?: string;
  Site?: string;
  Date?: string;
  Round?: string;
  White?: string;
  Black?: string;
  Result?: string;
  WhiteElo?: string;
  BlackElo?: string;
  TimeControl?: string;
  ECO?: string;
  Opening?: string;
  Termination?: string;
}

export interface Evaluation {
  score: number; // in centipawns, positive = white advantage
  mate: number | null; // moves to mate, positive = white mates
  depth: number;
  bestMove: string;
  pv: string[]; // principal variation
}

export interface MoveAnalysis {
  moveIndex: number;
  evaluation: Evaluation;
  previousEvaluation?: Evaluation;
  classification: MoveClassification;
  explanation?: string;
}

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'book';

export interface GameAnalysis {
  game: ParsedGame;
  moves: MoveAnalysis[];
  whiteAccuracy: number;
  blackAccuracy: number;
  isComplete: boolean;
}

// Exploration mode types
export interface ExplorationNode {
  id: string;
  fen: string;
  move: ChessMove | null;  // null pour la racine
  san: string | null;      // notation du coup en SAN
  evaluation?: Evaluation;
  children: string[];      // IDs des nœuds enfants
  parentId: string | null;
}

export interface ExplorationState {
  rootNodeId: string;
  currentNodeId: string;
  nodes: Map<string, ExplorationNode>;
  basePositionIndex: number;  // Index dans la partie principale où on a commencé l'exploration
}
