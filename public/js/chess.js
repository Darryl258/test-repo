// Minimal chess rules engine: legal move generation, castling, en passant,
// promotion, check, checkmate and stalemate.
(function (global) {
  'use strict';

  const START = [
    'rnbqkbnr', 'pppppppp', '........', '........',
    '........', '........', 'PPPPPPPP', 'RNBQKBNR',
  ];
  const FILES = 'abcdefgh';
  const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  const colorOf = (p) => (p === '.' ? null : p === p.toUpperCase() ? 'w' : 'b');
  const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const other = (color) => (color === 'w' ? 'b' : 'w');
  const square = (r, c) => FILES[c] + (8 - r);

  class Game {
    constructor() { this.reset(); }

    reset() {
      this.board = START.map((row) => row.split(''));
      this.turn = 'w';
      this.castling = { K: true, Q: true, k: true, q: true };
      this.ep = null;
      this.history = [];
      this.lastMove = null;
    }

    snapshot() {
      return {
        board: this.board.map((row) => row.slice()),
        turn: this.turn,
        castling: { ...this.castling },
        ep: this.ep ? this.ep.slice() : null,
        lastMove: this.lastMove,
      };
    }

    restore(s) {
      this.board = s.board.map((row) => row.slice());
      this.turn = s.turn;
      this.castling = { ...s.castling };
      this.ep = s.ep ? s.ep.slice() : null;
      this.lastMove = s.lastMove;
    }

    isAttacked(r, c, by) {
      const b = this.board;
      const pawnRow = r + (by === 'w' ? 1 : -1);
      const pawn = by === 'w' ? 'P' : 'p';
      for (const dc of [-1, 1]) {
        if (inBounds(pawnRow, c + dc) && b[pawnRow][c + dc] === pawn) return true;
      }
      const n = by === 'w' ? 'N' : 'n';
      for (const [dr, dc] of KNIGHT) {
        if (inBounds(r + dr, c + dc) && b[r + dr][c + dc] === n) return true;
      }
      const k = by === 'w' ? 'K' : 'k';
      for (const [dr, dc] of KING) {
        if (inBounds(r + dr, c + dc) && b[r + dr][c + dc] === k) return true;
      }
      const slides = [[ROOK_DIRS, 'RQ'], [BISHOP_DIRS, 'BQ']];
      for (const [dirs, kinds] of slides) {
        const attackers = by === 'w' ? kinds : kinds.toLowerCase();
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (inBounds(rr, cc)) {
            const p = b[rr][cc];
            if (p !== '.') {
              if (attackers.includes(p)) return true;
              break;
            }
            rr += dr; cc += dc;
          }
        }
      }
      return false;
    }

    findKing(color) {
      const k = color === 'w' ? 'K' : 'k';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (this.board[r][c] === k) return [r, c];
      return null;
    }

    inCheck(color = this.turn) {
      const [r, c] = this.findKing(color);
      return this.isAttacked(r, c, other(color));
    }

    pseudoMovesFrom(r, c) {
      const b = this.board;
      const p = b[r][c];
      const color = colorOf(p);
      const moves = [];
      const add = (tr, tc, extra = {}) => moves.push({ from: [r, c], to: [tr, tc], piece: p, captured: b[tr][tc], ...extra });
      const kind = p.toUpperCase();

      if (kind === 'P') {
        const d = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;
        const promo = (tr) => (tr === promoRow ? { promo: 'q' } : {});
        if (inBounds(r + d, c) && b[r + d][c] === '.') {
          add(r + d, c, promo(r + d));
          if (r === startRow && b[r + 2 * d][c] === '.') add(r + 2 * d, c);
        }
        for (const dc of [-1, 1]) {
          const tr = r + d, tc = c + dc;
          if (!inBounds(tr, tc)) continue;
          if (b[tr][tc] !== '.' && colorOf(b[tr][tc]) !== color) add(tr, tc, promo(tr));
          else if (this.ep && this.ep[0] === tr && this.ep[1] === tc) add(tr, tc, { ep: true, captured: b[r][tc] });
        }
      } else if (kind === 'N' || kind === 'K') {
        for (const [dr, dc] of kind === 'N' ? KNIGHT : KING) {
          const tr = r + dr, tc = c + dc;
          if (inBounds(tr, tc) && colorOf(b[tr][tc]) !== color) add(tr, tc);
        }
        if (kind === 'K') this.castleMoves(r, c, color, add);
      } else {
        const dirs = kind === 'R' ? ROOK_DIRS : kind === 'B' ? BISHOP_DIRS : ROOK_DIRS.concat(BISHOP_DIRS);
        for (const [dr, dc] of dirs) {
          let tr = r + dr, tc = c + dc;
          while (inBounds(tr, tc)) {
            if (b[tr][tc] === '.') add(tr, tc);
            else {
              if (colorOf(b[tr][tc]) !== color) add(tr, tc);
              break;
            }
            tr += dr; tc += dc;
          }
        }
      }
      return moves;
    }

    castleMoves(r, c, color, add) {
      const row = color === 'w' ? 7 : 0;
      if (r !== row || c !== 4) return;
      const b = this.board;
      const enemy = other(color);
      const rook = color === 'w' ? 'R' : 'r';
      const [kRight, qRight] = color === 'w' ? ['K', 'Q'] : ['k', 'q'];
      if (this.isAttacked(row, 4, enemy)) return;
      if (this.castling[kRight] && b[row][7] === rook && b[row][5] === '.' && b[row][6] === '.' &&
          !this.isAttacked(row, 5, enemy) && !this.isAttacked(row, 6, enemy)) {
        add(row, 6, { castle: 'K' });
      }
      if (this.castling[qRight] && b[row][0] === rook && b[row][1] === '.' && b[row][2] === '.' && b[row][3] === '.' &&
          !this.isAttacked(row, 3, enemy) && !this.isAttacked(row, 2, enemy)) {
        add(row, 2, { castle: 'Q' });
      }
    }

    apply(m) {
      const b = this.board;
      const p = b[m.from[0]][m.from[1]];
      const color = colorOf(p);
      b[m.to[0]][m.to[1]] = m.promo ? (color === 'w' ? m.promo.toUpperCase() : m.promo.toLowerCase()) : p;
      b[m.from[0]][m.from[1]] = '.';
      if (m.ep) b[m.from[0]][m.to[1]] = '.';
      if (m.castle) {
        const row = m.from[0];
        if (m.castle === 'K') { b[row][5] = b[row][7]; b[row][7] = '.'; }
        else { b[row][3] = b[row][0]; b[row][0] = '.'; }
      }
      if (p === 'K') this.castling.K = this.castling.Q = false;
      if (p === 'k') this.castling.k = this.castling.q = false;
      for (const [r, c] of [m.from, m.to]) {
        if (r === 7 && c === 0) this.castling.Q = false;
        if (r === 7 && c === 7) this.castling.K = false;
        if (r === 0 && c === 0) this.castling.q = false;
        if (r === 0 && c === 7) this.castling.k = false;
      }
      this.ep = p.toUpperCase() === 'P' && Math.abs(m.to[0] - m.from[0]) === 2
        ? [(m.from[0] + m.to[0]) / 2, m.from[1]] : null;
      this.turn = other(this.turn);
      this.lastMove = m;
    }

    legalMovesFrom(r, c) {
      if (colorOf(this.board[r][c]) !== this.turn) return [];
      const mover = this.turn;
      return this.pseudoMovesFrom(r, c).filter((m) => {
        const s = this.snapshot();
        this.apply(m);
        const ok = !this.inCheck(mover);
        this.restore(s);
        return ok;
      });
    }

    legalMoves() {
      const all = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) all.push(...this.legalMovesFrom(r, c));
      return all;
    }

    status() {
      const noMoves = this.legalMoves().length === 0;
      const check = this.inCheck();
      if (noMoves) return check ? 'checkmate' : 'stalemate';
      if (this.insufficientMaterial()) return 'draw';
      return check ? 'check' : 'playing';
    }

    insufficientMaterial() {
      const pieces = this.board.flat().filter((p) => p !== '.' && p.toUpperCase() !== 'K');
      return pieces.length === 0 || (pieces.length === 1 && 'NB'.includes(pieces[0].toUpperCase()));
    }

    notation(m) {
      if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
      const kind = m.piece.toUpperCase();
      const capture = m.captured !== '.' && m.captured !== undefined;
      let s = kind === 'P' ? (capture ? FILES[m.from[1]] : '') : kind;
      s += (capture ? 'x' : '') + square(m.to[0], m.to[1]);
      if (m.promo) s += '=' + m.promo.toUpperCase();
      return s;
    }

    move(from, to, promo = 'q') {
      const m = this.legalMovesFrom(from[0], from[1]).find((x) => x.to[0] === to[0] && x.to[1] === to[1]);
      if (!m) return null;
      if (m.promo) m.promo = promo;
      const before = this.snapshot();
      this.apply(m);
      const st = this.status();
      const san = this.notation(m) + (st === 'checkmate' ? '#' : st === 'check' ? '+' : '');
      this.history.push({ before, san });
      return m;
    }

    undo() {
      const last = this.history.pop();
      if (last) this.restore(last.before);
      return !!last;
    }
  }

  global.Chess = { Game, colorOf, square };
})(typeof window !== 'undefined' ? window : globalThis);
