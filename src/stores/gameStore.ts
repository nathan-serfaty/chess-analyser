import { create } from 'zustand';
import { Chess } from 'chess.js';
import type { ChessMove, ParsedGame, GameHeaders, Evaluation, MoveAnalysis, MoveClassification, ExplorationNode, ExplorationState } from '@/types/chess';

interface GameState {
  // Game data
  pgn: string;
  headers: GameHeaders;
  moves: ChessMove[];
  fens: string[];

  // Navigation
  currentMoveIndex: number;

  // Analysis
  evaluations: Map<number, Evaluation>;
  explanations: Map<number, string>;
  isAnalyzing: boolean;
  analysisProgress: number;

  // Variantes (branches alternatives explorées)
  exploration: ExplorationState | null;
  isInVariant: boolean; // true si on est dans une variante (pas sur la ligne principale)

  // Actions
  loadPGN: (pgn: string) => boolean;
  goToMove: (index: number) => void;
  nextMove: () => void;
  prevMove: () => void;
  goToStart: () => void;
  goToEnd: () => void;
  setEvaluation: (moveIndex: number, evaluation: Evaluation) => void;
  setExplanation: (moveIndex: number, explanation: string) => void;
  setAnalyzing: (isAnalyzing: boolean) => void;
  setAnalysisProgress: (progress: number) => void;
  getCurrentFen: () => string;
  getClassification: (moveIndex: number) => MoveClassification;
  reset: () => void;

  // Variante actions
  playMove: (from: string, to: string, promotion?: string) => boolean;
  playMoveSan: (san: string) => boolean;
  goBack: () => void;
  goToMainLine: () => void;
  navigateToNode: (nodeId: string) => void;
  setVariantEvaluation: (nodeId: string, evaluation: Evaluation) => void;
  getActiveFen: () => string;
  getCurrentNode: () => ExplorationNode | null;
  getVariantPath: () => ExplorationNode[];
  clearVariant: () => void;
}

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function generateNodeId(): string {
  return Math.random().toString(36).substring(2, 11);
}

function classifyMove(evalBefore: Evaluation | undefined, evalAfter: Evaluation | undefined, color: 'w' | 'b'): MoveClassification {
  if (!evalBefore || !evalAfter) return 'book';

  const multiplier = color === 'w' ? 1 : -1;
  const scoreBefore = evalBefore.mate !== null ? (evalBefore.mate > 0 ? 10000 : -10000) : evalBefore.score;
  const scoreAfter = evalAfter.mate !== null ? (evalAfter.mate > 0 ? 10000 : -10000) : evalAfter.score;

  const delta = (scoreAfter - scoreBefore) * multiplier;

  // Classification based on centipawn loss
  if (delta >= 50) return 'brilliant';
  if (delta >= 20) return 'great';
  if (delta >= 0) return 'best';
  if (delta >= -10) return 'excellent';
  if (delta >= -25) return 'good';
  if (delta >= -50) return 'inaccuracy';
  if (delta >= -100) return 'mistake';
  return 'blunder';
}

export const useGameStore = create<GameState>((set, get) => ({
  pgn: '',
  headers: {},
  moves: [],
  fens: [INITIAL_FEN],
  currentMoveIndex: 0,
  evaluations: new Map(),
  explanations: new Map(),
  isAnalyzing: false,
  analysisProgress: 0,
  exploration: null,
  isInVariant: false,

  loadPGN: (pgn: string) => {
    try {
      const chess = new Chess();
      chess.loadPgn(pgn);

      const headers: GameHeaders = {};
      const pgnHeaders = chess.header();
      Object.entries(pgnHeaders).forEach(([key, value]) => {
        if (value) {
          (headers as Record<string, string>)[key] = value;
        }
      });

      const moves: ChessMove[] = [];
      const fens: string[] = [INITIAL_FEN];

      const history = chess.history({ verbose: true });

      // Reset and replay to get FENs
      chess.reset();

      for (const move of history) {
        chess.move(move.san);
        moves.push({
          from: move.from,
          to: move.to,
          san: move.san,
          fen: chess.fen(),
          color: move.color,
          piece: move.piece,
          captured: move.captured,
          promotion: move.promotion,
          flags: move.flags,
        });
        fens.push(chess.fen());
      }

      set({
        pgn,
        headers,
        moves,
        fens,
        currentMoveIndex: 0,
        evaluations: new Map(),
        explanations: new Map(),
        isAnalyzing: false,
        analysisProgress: 0,
        exploration: null,
        isInVariant: false,
      });

      return true;
    } catch {
      console.error('Failed to parse PGN');
      return false;
    }
  },

  goToMove: (index: number) => {
    const { fens } = get();
    if (index >= 0 && index < fens.length) {
      set({ currentMoveIndex: index });
    }
  },

  nextMove: () => {
    const { currentMoveIndex, fens } = get();
    if (currentMoveIndex < fens.length - 1) {
      set({ currentMoveIndex: currentMoveIndex + 1 });
    }
  },

  prevMove: () => {
    const { currentMoveIndex } = get();
    if (currentMoveIndex > 0) {
      set({ currentMoveIndex: currentMoveIndex - 1 });
    }
  },

  goToStart: () => {
    set({ currentMoveIndex: 0 });
  },

  goToEnd: () => {
    const { fens } = get();
    set({ currentMoveIndex: fens.length - 1 });
  },

  setEvaluation: (moveIndex: number, evaluation: Evaluation) => {
    const { evaluations } = get();
    const newEvaluations = new Map(evaluations);
    newEvaluations.set(moveIndex, evaluation);
    set({ evaluations: newEvaluations });
  },

  setExplanation: (moveIndex: number, explanation: string) => {
    const { explanations } = get();
    const newExplanations = new Map(explanations);
    newExplanations.set(moveIndex, explanation);
    set({ explanations: newExplanations });
  },

  setAnalyzing: (isAnalyzing: boolean) => {
    set({ isAnalyzing });
  },

  setAnalysisProgress: (progress: number) => {
    set({ analysisProgress: progress });
  },

  getCurrentFen: () => {
    const { fens, currentMoveIndex } = get();
    return fens[currentMoveIndex] || INITIAL_FEN;
  },

  getClassification: (moveIndex: number) => {
    const { evaluations, moves } = get();
    if (moveIndex < 1) return 'book';

    const evalBefore = evaluations.get(moveIndex - 1);
    const evalAfter = evaluations.get(moveIndex);
    const move = moves[moveIndex - 1];

    if (!move) return 'book';

    return classifyMove(evalBefore, evalAfter, move.color);
  },

  reset: () => {
    set({
      pgn: '',
      headers: {},
      moves: [],
      fens: [INITIAL_FEN],
      currentMoveIndex: 0,
      evaluations: new Map(),
      explanations: new Map(),
      isAnalyzing: false,
      analysisProgress: 0,
      exploration: null,
      isInVariant: false,
    });
  },

  // Jouer un coup (crée automatiquement une variante si nécessaire)
  playMove: (from: string, to: string, promotion?: string) => {
    const { fens, currentMoveIndex, exploration, isInVariant } = get();

    // Déterminer le FEN actuel
    let currentFen: string;
    let currentNode: ExplorationNode | null = null;

    if (isInVariant && exploration) {
      currentNode = exploration.nodes.get(exploration.currentNodeId) || null;
      currentFen = currentNode?.fen || fens[currentMoveIndex] || INITIAL_FEN;
    } else {
      currentFen = fens[currentMoveIndex] || INITIAL_FEN;
    }

    const chess = new Chess(currentFen);

    try {
      const moveResult = chess.move({ from, to, promotion });
      if (!moveResult) return false;

      // Si on est déjà dans une variante, continuer dans cette variante
      if (isInVariant && exploration && currentNode) {
        // Vérifier si ce coup existe déjà comme enfant
        const existingChild = currentNode.children
          .map(id => exploration.nodes.get(id))
          .find(node => node?.san === moveResult.san);

        if (existingChild) {
          set({
            exploration: {
              ...exploration,
              currentNodeId: existingChild.id,
            },
          });
          return true;
        }

        // Créer un nouveau nœud
        const newNodeId = generateNodeId();
        const newNode: ExplorationNode = {
          id: newNodeId,
          fen: chess.fen(),
          move: {
            from: moveResult.from,
            to: moveResult.to,
            san: moveResult.san,
            fen: chess.fen(),
            color: moveResult.color,
            piece: moveResult.piece,
            captured: moveResult.captured,
            promotion: moveResult.promotion,
            flags: moveResult.flags,
          },
          san: moveResult.san,
          children: [],
          parentId: currentNode.id,
        };

        const newNodes = new Map(exploration.nodes);
        newNodes.set(newNodeId, newNode);
        newNodes.set(currentNode.id, {
          ...currentNode,
          children: [...currentNode.children, newNodeId],
        });

        set({
          exploration: {
            ...exploration,
            currentNodeId: newNodeId,
            nodes: newNodes,
          },
        });
        return true;
      }

      // Sinon, créer une nouvelle variante depuis la position actuelle
      const rootId = generateNodeId();
      const rootNode: ExplorationNode = {
        id: rootId,
        fen: currentFen,
        move: null,
        san: null,
        children: [],
        parentId: null,
      };

      const newNodeId = generateNodeId();
      const newNode: ExplorationNode = {
        id: newNodeId,
        fen: chess.fen(),
        move: {
          from: moveResult.from,
          to: moveResult.to,
          san: moveResult.san,
          fen: chess.fen(),
          color: moveResult.color,
          piece: moveResult.piece,
          captured: moveResult.captured,
          promotion: moveResult.promotion,
          flags: moveResult.flags,
        },
        san: moveResult.san,
        children: [],
        parentId: rootId,
      };

      rootNode.children = [newNodeId];

      const nodes = new Map<string, ExplorationNode>();
      nodes.set(rootId, rootNode);
      nodes.set(newNodeId, newNode);

      set({
        exploration: {
          rootNodeId: rootId,
          currentNodeId: newNodeId,
          nodes,
          basePositionIndex: currentMoveIndex,
        },
        isInVariant: true,
      });

      return true;
    } catch {
      return false;
    }
  },

  playMoveSan: (san: string) => {
    const { fens, currentMoveIndex, exploration, isInVariant } = get();

    let currentFen: string;
    if (isInVariant && exploration) {
      const currentNode = exploration.nodes.get(exploration.currentNodeId);
      currentFen = currentNode?.fen || fens[currentMoveIndex] || INITIAL_FEN;
    } else {
      currentFen = fens[currentMoveIndex] || INITIAL_FEN;
    }

    const chess = new Chess(currentFen);

    try {
      const moveResult = chess.move(san);
      if (!moveResult) return false;
      return get().playMove(moveResult.from, moveResult.to, moveResult.promotion);
    } catch {
      return false;
    }
  },

  goBack: () => {
    const { exploration, isInVariant } = get();

    if (!isInVariant || !exploration) return;

    const currentNode = exploration.nodes.get(exploration.currentNodeId);
    if (!currentNode || !currentNode.parentId) return;

    // Remonter au parent (on reste dans la variante même à la racine)
    set({
      exploration: {
        ...exploration,
        currentNodeId: currentNode.parentId,
      },
    });
  },

  goToMainLine: () => {
    set({
      isInVariant: false,
    });
  },

  navigateToNode: (nodeId: string) => {
    const { exploration } = get();
    if (!exploration) return;

    if (exploration.nodes.has(nodeId)) {
      const node = exploration.nodes.get(nodeId);
      const isRoot = node?.parentId === null;

      set({
        exploration: {
          ...exploration,
          currentNodeId: nodeId,
        },
        isInVariant: !isRoot,
      });
    }
  },

  setVariantEvaluation: (nodeId: string, evaluation: Evaluation) => {
    const { exploration } = get();
    if (!exploration) return;

    const node = exploration.nodes.get(nodeId);
    if (!node) return;

    const newNodes = new Map(exploration.nodes);
    newNodes.set(nodeId, { ...node, evaluation });

    set({
      exploration: {
        ...exploration,
        nodes: newNodes,
      },
    });
  },

  getActiveFen: () => {
    const { fens, currentMoveIndex, exploration, isInVariant } = get();

    if (isInVariant && exploration) {
      const currentNode = exploration.nodes.get(exploration.currentNodeId);
      return currentNode?.fen || fens[currentMoveIndex] || INITIAL_FEN;
    }

    return fens[currentMoveIndex] || INITIAL_FEN;
  },

  getCurrentNode: () => {
    const { exploration, isInVariant } = get();
    if (!isInVariant || !exploration) return null;
    return exploration.nodes.get(exploration.currentNodeId) || null;
  },

  getVariantPath: () => {
    const { exploration, isInVariant } = get();
    if (!isInVariant || !exploration) return [];

    const path: ExplorationNode[] = [];
    let currentId: string | null = exploration.currentNodeId;

    while (currentId) {
      const node = exploration.nodes.get(currentId);
      if (!node) break;
      path.unshift(node);
      currentId = node.parentId;
    }

    return path;
  },

  clearVariant: () => {
    set({
      exploration: null,
      isInVariant: false,
    });
  },
}));
