(function () {
  'use strict';

  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const game = new Chess.Game();
  let selected = null;
  let targets = [];
  let flipped = false;

  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const movesEl = document.getElementById('moves');
  const promoEl = document.getElementById('promo');

  function render() {
    boardEl.innerHTML = '';
    const st = game.status();
    const kingInCheck = st === 'check' || st === 'checkmate' ? game.findKing(game.turn) : null;
    const last = game.lastMove;

    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const r = flipped ? 7 - i : i;
        const c = flipped ? 7 - j : j;
        const sq = document.createElement('div');
        sq.className = 'square ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
        sq.dataset.r = r;
        sq.dataset.c = c;

        if (selected && selected[0] === r && selected[1] === c) sq.classList.add('selected');
        if (last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c))) sq.classList.add('last');
        if (kingInCheck && kingInCheck[0] === r && kingInCheck[1] === c) sq.classList.add('check');

        const p = game.board[r][c];
        if (p !== '.') {
          const span = document.createElement('span');
          span.className = 'piece ' + (Chess.colorOf(p) === 'w' ? 'white' : 'black');
          span.textContent = GLYPH[p.toLowerCase()];
          sq.appendChild(span);
        }
        if (targets.some((m) => m.to[0] === r && m.to[1] === c)) {
          sq.classList.add(p === '.' ? 'target' : 'target-capture');
        }

        if (j === 0) sq.dataset.rank = 8 - r;
        if (i === 7) sq.dataset.file = 'abcdefgh'[c];
        boardEl.appendChild(sq);
      }
    }

    const side = game.turn === 'w' ? 'White' : 'Black';
    const winner = game.turn === 'w' ? 'Black' : 'White';
    statusEl.textContent = {
      playing: `${side} to move`,
      check: `${side} is in check`,
      checkmate: `Checkmate — ${winner} wins`,
      stalemate: 'Stalemate — draw',
      draw: 'Draw — insufficient material',
    }[st];

    movesEl.innerHTML = '';
    for (let k = 0; k < game.history.length; k += 2) {
      const li = document.createElement('li');
      li.textContent = game.history[k].san + (game.history[k + 1] ? '  ' + game.history[k + 1].san : '');
      movesEl.appendChild(li);
    }
    movesEl.scrollTop = movesEl.scrollHeight;
  }

  boardEl.addEventListener('click', (e) => {
    const sq = e.target.closest('.square');
    if (!sq) return;
    const r = Number(sq.dataset.r);
    const c = Number(sq.dataset.c);
    const st = game.status();
    if (st === 'checkmate' || st === 'stalemate' || st === 'draw') return;

    if (selected && targets.some((m) => m.to[0] === r && m.to[1] === c)) {
      game.move(selected, [r, c], promoEl.value);
      selected = null;
      targets = [];
    } else if (Chess.colorOf(game.board[r][c]) === game.turn) {
      selected = [r, c];
      targets = game.legalMovesFrom(r, c);
    } else {
      selected = null;
      targets = [];
    }
    render();
  });

  document.getElementById('new').onclick = () => { game.reset(); selected = null; targets = []; render(); };
  document.getElementById('undo').onclick = () => { game.undo(); selected = null; targets = []; render(); };
  document.getElementById('flip').onclick = () => { flipped = !flipped; render(); };

  render();
})();
