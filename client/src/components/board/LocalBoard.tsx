import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';

interface LastMove {
  from: Square;
  to: Square;
}

export function LocalBoard() {
  const [game, setGame] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<LastMove | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');

  const fen = game.fen();
  const turn = game.turn();
  const inCheck = game.inCheck();

  const tryMove = (from: Square, to: Square): boolean => {
    const next = new Chess(fen);
    try {
      const move = next.move({ from, to, promotion: 'q' });
      if (!move) return false;
      setGame(next);
      setLastMove({ from: move.from, to: move.to });
      setSelectedSquare(null);
      return true;
    } catch {
      return false;
    }
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }): boolean => {
    if (!targetSquare) return false;
    return tryMove(sourceSquare as Square, targetSquare as Square);
  };

  const handleSquareClick = ({ square }: { square: string }) => {
    const sq = square as Square;

    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }
      if (tryMove(selectedSquare, sq)) {
        return;
      }
    }

    const piece = game.get(sq);
    if (piece && piece.color === turn) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: 'rgba(234, 179, 8, 0.35)' };
      styles[lastMove.to] = { backgroundColor: 'rgba(234, 179, 8, 0.45)' };
    }

    if (inCheck) {
      const board = game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (piece && piece.type === 'k' && piece.color === turn) {
            const file = String.fromCharCode(97 + c);
            const rank = String(8 - r);
            styles[`${file}${rank}`] = {
              background:
                'radial-gradient(circle, rgba(220,38,38,0.85) 0%, rgba(220,38,38,0.35) 65%, transparent 75%)',
            };
          }
        }
      }
    }

    if (selectedSquare) {
      styles[selectedSquare] = {
        ...styles[selectedSquare],
        backgroundColor: 'rgba(16, 185, 129, 0.4)',
      };

      const moves = game.moves({ square: selectedSquare, verbose: true });
      for (const m of moves) {
        const hasTarget = Boolean(game.get(m.to));
        styles[m.to] = {
          ...styles[m.to],
          background: hasTarget
            ? 'radial-gradient(circle, transparent 58%, rgba(16, 185, 129, 0.6) 60%, rgba(16, 185, 129, 0.6) 72%, transparent 74%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.65) 22%, transparent 24%)',
        };
      }
    }

    return styles;
  }, [game, inCheck, lastMove, selectedSquare, turn]);

  const handleReset = () => {
    setGame(new Chess());
    setSelectedSquare(null);
    setLastMove(null);
  };

  return (
    <div className="flex flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="w-full max-w-[520px]">
        <Chessboard
          options={{
            id: 'local-board',
            position: fen,
            boardOrientation: orientation,
            squareStyles,
            onPieceDrop: handlePieceDrop,
            onSquareClick: handleSquareClick,
            darkSquareStyle: { backgroundColor: '#4f7a65' },
            lightSquareStyle: { backgroundColor: '#efe7d6' },
            boardStyle: {
              borderRadius: '8px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
            },
          }}
        />
      </div>

      <aside className="w-full max-w-[520px] space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm md:w-72">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-emerald-950">Local Two-Player</h2>
          <p className="text-sm text-stone-600">
            Turn: <strong>{turn === 'w' ? 'White' : 'Black'}</strong>
            {inCheck && <span className="ml-2 font-semibold text-red-600">(Check!)</span>}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setOrientation((prev) => (prev === 'white' ? 'black' : 'white'))}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-800 hover:bg-stone-100"
          >
            Flip Board ({orientation === 'white' ? 'White bottom' : 'Black bottom'})
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md bg-emerald-800 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          >
            New Game
          </button>
        </div>
      </aside>
    </div>
  );
}
