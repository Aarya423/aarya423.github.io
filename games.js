// Chess: the visitor plays white against a simple computer
const Chess = (() => {
  const side = p => !p ? null : p === p.toUpperCase() ? 'w' : 'b';
  const other = c => c === 'w' ? 'b' : 'w';
  const DIRS = { n: [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]], b: [[1,1],[1,-1],[-1,1],[-1,-1]], r: [[1,0],[-1,0],[0,1],[0,-1]] };
  DIRS.q = DIRS.k = [...DIRS.b, ...DIRS.r];
  const at = (i, dx, dy) => { const x = i % 8 + dx, y = (i >> 3) + dy; return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x; };
  const start = () => ({ b: [...'rnbqkbnr', ...'pppppppp', ...Array(32).fill(''), ...'PPPPPPPP', ...'RNBQKBNR'], turn: 'w', castle: 'KQkq', ep: -1 });
  function attacked(b, sq, by) {
    const is = (i, types) => i >= 0 && side(b[i]) === by && types.includes(b[i].toLowerCase());
    const py = by === 'w' ? 1 : -1;
    if (is(at(sq, 1, py), 'p') || is(at(sq, -1, py), 'p')) return true;
    if (DIRS.n.some(([x, y]) => is(at(sq, x, y), 'n')) || DIRS.k.some(([x, y]) => is(at(sq, x, y), 'k'))) return true;
    return [['b', 'bq'], ['r', 'rq']].some(([d, types]) => DIRS[d].some(([x, y]) => {
      let i = at(sq, x, y);
      while (i >= 0 && !b[i]) i = at(i, x, y);
      return is(i, types);
    }));
  }
  const inCheck = (s, c) => attacked(s.b, s.b.indexOf(c === 'w' ? 'K' : 'k'), other(c));
  function pseudo(s, i) {
    const { b } = s, p = b[i], c = side(p), t = p.toLowerCase(), out = [];
    const add = to => out.push({ from: i, to });
    if (t === 'p') {
      const d = c === 'w' ? -1 : 1, one = at(i, 0, d);
      if (one >= 0 && !b[one]) {
        add(one);
        if ((i >> 3) === (c === 'w' ? 6 : 1) && !b[at(i, 0, 2 * d)]) add(at(i, 0, 2 * d));
      }
      for (const dx of [-1, 1]) {
        const to = at(i, dx, d);
        if (to >= 0 && (side(b[to]) === other(c) || to === s.ep)) add(to);
      }
      return out;
    }
    for (const [x, y] of DIRS[t]) {
      let to = at(i, x, y);
      while (to >= 0 && side(b[to]) !== c) {
        add(to);
        if (b[to] || t === 'n' || t === 'k') break;
        to = at(to, x, y);
      }
    }
    if (t === 'k' && i === (c === 'w' ? 60 : 4) && !inCheck(s, c)) {
      const rook = c === 'w' ? 'R' : 'r';
      if (s.castle.includes(c === 'w' ? 'K' : 'k') && b[i+3] === rook && !b[i+1] && !b[i+2] && !attacked(b, i+1, other(c))) add(i + 2);
      if (s.castle.includes(c === 'w' ? 'Q' : 'q') && b[i-4] === rook && !b[i-1] && !b[i-2] && !b[i-3] && !attacked(b, i-1, other(c))) add(i - 2);
    }
    return out;
  }
  function apply(s, { from, to }) {
    const b = s.b.slice(), p = b[from], t = p.toLowerCase(), c = side(p);
    if (t === 'p' && to === s.ep) b[to + (c === 'w' ? 8 : -8)] = '';
    b[to] = p; b[from] = '';
    if (t === 'p' && (to < 8 || to > 55)) b[to] = c === 'w' ? 'Q' : 'q';
    if (t === 'k' && Math.abs(to - from) === 2) {
      const [rf, rt] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
      b[rt] = b[rf]; b[rf] = '';
    }
    let castle = s.castle;
    for (const [sq, flags] of [[60,'KQ'],[4,'kq'],[63,'K'],[56,'Q'],[7,'k'],[0,'q']])
      if (from === sq || to === sq) castle = [...castle].filter(f => !flags.includes(f)).join('');
    return { b, turn: other(c), castle, ep: t === 'p' && Math.abs(to - from) === 16 ? (to + from) / 2 : -1 };
  }
  const legal = s => s.b.flatMap((p, i) => side(p) === s.turn ? pseudo(s, i) : []).filter(m => !inCheck(apply(s, m), s.turn));
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const material = b => b.reduce((n, p) => n + (p ? VALUE[p.toLowerCase()] * (side(p) === 'b' ? 1 : -1) : 0), 0);
  // looks one reply ahead, so it takes free pieces and avoids giving them away
  function choose(s) {
    let best, top = -Infinity;
    for (const m of legal(s)) {
      const next = apply(s, m), replies = legal(next);
      let worst = replies.length ? Math.min(...replies.map(r => material(apply(next, r).b))) : inCheck(next, 'w') ? 1000 : 0;
      worst += Math.random() * 0.5;
      if (worst > top) { top = worst; best = m; }
    }
    return best;
  }
  return { start, legal, apply, choose, inCheck, side };
})();

(() => {
  const board = document.querySelector('#chessboard'), status = document.querySelector('#chess-status');
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  let s, moves, from, timer;
  function draw() {
    const targets = moves.filter(m => m.from === from).map(m => m.to);
    s.b.forEach((p, i) => {
      const el = board.children[i];
      el.textContent = p ? GLYPH[p.toLowerCase()] + '\uFE0E' : '';
      el.className = `${(i + (i >> 3)) % 2 ? 'dark' : ''} ${p ? Chess.side(p) : ''} ${i === from ? 'sel' : ''} ${targets.includes(i) ? 'to' : ''}`;
      el.setAttribute('aria-label', `${'abcdefgh'[i % 8]}${8 - (i >> 3)} ${p ? (Chess.side(p) === 'w' ? 'white ' : 'black ') + NAME[p.toLowerCase()] : 'empty'}`);
    });
  }
  function update() {
    moves = Chess.legal(s);
    const check = Chess.inCheck(s, s.turn);
    status.textContent = !moves.length ? (check ? (s.turn === 'w' ? 'Checkmate. The computer wins.' : 'Checkmate. You win!') : 'Stalemate.')
      : s.turn === 'w' ? (check ? 'Check! Your move.' : 'Your move (white).') : 'Computer is thinking…';
    draw();
    if (s.turn === 'b' && moves.length) timer = setTimeout(() => { s = Chess.apply(s, Chess.choose(s)); update(); }, 350);
  }
  function click(i) {
    if (s.turn !== 'w') return;
    const move = moves.find(m => m.from === from && m.to === i);
    if (move) { s = Chess.apply(s, move); from = -1; update(); return; }
    from = Chess.side(s.b[i]) === 'w' ? i : -1;
    draw();
  }
  function newGame() { clearTimeout(timer); s = Chess.start(); from = -1; update(); }
  for (let i = 0; i < 64; i++) {
    const el = document.createElement('button');
    el.onclick = () => click(i);
    board.append(el);
  }
  document.querySelector('#chess-new').onclick = newGame;
  newGame();
})();

// Klondike solitaire, draw one
(() => {
  const table = document.querySelector('#table'), status = document.querySelector('#sol-status');
  const red = c => c.suit === 1 || c.suit === 2;
  let piles, sel;
  function deal() {
    const deck = Array.from({ length: 52 }, (_, i) => ({ suit: Math.floor(i / 13), rank: i % 13 + 1, up: false }));
    for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    // 0 stock, 1 waste, 2-5 foundations, 6-12 columns
    piles = Array.from({ length: 13 }, () => []);
    for (let col = 0; col < 7; col++) {
      piles[6 + col] = deck.splice(0, col + 1);
      piles[6 + col][col].up = true;
    }
    piles[0] = deck;
    sel = null;
    status.textContent = 'Click a card, then where it should go.';
    draw();
  }
  function canDrop(cards, p) {
    const c = cards[0], top = piles[p].at(-1);
    if (p >= 2 && p <= 5) return cards.length === 1 && (top ? top.suit === c.suit && c.rank === top.rank + 1 : c.rank === 1);
    if (p >= 6) return top ? top.up && red(top) !== red(c) && c.rank === top.rank - 1 : c.rank === 13;
    return false;
  }
  function move(src, index, dest) {
    if (src === dest || !canDrop(piles[src].slice(index), dest)) return false;
    piles[dest].push(...piles[src].splice(index));
    if (src >= 6 && piles[src].length) piles[src].at(-1).up = true;
    if ([2, 3, 4, 5].every(p => piles[p].length === 13)) status.textContent = 'You won!';
    return true;
  }
  function click(p, i) {
    if (p === 0) {
      if (piles[0].length) piles[1].push(Object.assign(piles[0].pop(), { up: true }));
      else piles[0] = piles[1].splice(0).reverse().map(c => Object.assign(c, { up: false }));
      sel = null;
    } else if (sel && sel.p === p && sel.i === i) {
      // second click on the same card sends it to a foundation if it fits
      [2, 3, 4, 5].some(f => move(p, i, f));
      sel = null;
    } else if (sel && move(sel.p, sel.i, p)) sel = null;
    else sel = piles[p][i]?.up ? { p, i } : null;
    draw();
  }
  function cardEl(p, i) {
    const c = piles[p][i], el = document.createElement('button');
    el.className = 'card';
    if (!c) { el.classList.add('empty'); el.textContent = p === 0 ? '↻' : p >= 2 && p <= 5 ? 'A' : ''; el.setAttribute('aria-label', 'Empty pile'); }
    else if (!c.up) { el.classList.add('back'); el.setAttribute('aria-label', 'Face-down card'); }
    else {
      el.textContent = (['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][c.rank - 1]) + '♠♥♦♣'[c.suit] + '\uFE0E';
      if (red(c)) el.classList.add('red');
      if (sel && sel.p === p && i >= sel.i) el.classList.add('sel');
    }
    el.onclick = () => click(p, Math.max(i, 0));
    return el;
  }
  function draw() {
    table.innerHTML = '';
    [0, 1, null, 2, 3, 4, 5].forEach(p => table.append(p === null ? document.createElement('div') : cardEl(p, piles[p].length - 1)));
    for (let p = 6; p < 13; p++) {
      const col = document.createElement('div');
      col.className = 'col';
      if (!piles[p].length) col.append(cardEl(p, -1));
      piles[p].forEach((_, i) => col.append(cardEl(p, i)));
      table.append(col);
    }
  }
  document.querySelector('#sol-new').onclick = deal;
  deal();
})();
