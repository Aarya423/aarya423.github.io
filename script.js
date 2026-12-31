const form = document.querySelector('form');
const out = form.querySelector('output');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  out.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error();
    form.reset();
    out.textContent = 'Message sent.';
  } catch {
    out.textContent = 'Your message didn’t send. Please email aaryapatel1@hotmail.com instead.';
  }
  button.disabled = false;
});
const $ = (q, el = document) => el.querySelector(q);
const wins = [...document.querySelectorAll('.win')];
const tasks = $('#tasks'), menu = $('#menu'), start = $('#start');
let z = 1, opened = 0;
function focusWin(w) {
  w.style.zIndex = ++z;
  wins.forEach(x => x.classList.toggle('front', x === w));
  [...tasks.children].forEach(t => t.classList.toggle('on', t.dataset.id === w.id));
}
function openWin(id) {
  const w = document.getElementById(id);
  if (!$(`[data-id="${id}"]`, tasks)) {
    const t = document.createElement('button');
    t.dataset.id = id;
    t.innerHTML = $('.bar span', w).innerHTML;
    t.onclick = () => openWin(id);
    tasks.append(t);
    const step = opened++ % 6;
    w.style.left = `${110 + step * 24}px`;
    w.style.top = `${12 + step * 20}px`;
    w.style.maxHeight = `calc(100dvh - ${70 + step * 20}px)`;
  }
  w.hidden = false;
  focusWin(w);
}
function showMenu(show) { menu.hidden = !show; start.setAttribute('aria-expanded', show); }
start.onclick = () => showMenu(menu.hidden);
document.addEventListener('click', e => {
  const opener = e.target.closest('[data-open]');
  if (opener) { e.preventDefault(); openWin(opener.dataset.open); }
  if (!e.target.closest('#start')) showMenu(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') showMenu(false); });
wins.forEach(w => {
  w.addEventListener('pointerdown', () => focusWin(w));
  $('.min', w).onclick = () => { w.hidden = true; };
  $('.max', w).onclick = () => w.classList.toggle('max');
  $('.close', w).onclick = () => { w.hidden = true; $(`[data-id="${w.id}"]`, tasks)?.remove(); };
  const bar = $('.bar', w);
  bar.onpointerdown = e => {
    if (e.target.closest('button') || innerWidth <= 700 || w.classList.contains('max')) return;
    const dx = e.clientX - w.offsetLeft, dy = e.clientY - w.offsetTop;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = m => {
      w.style.left = `${Math.min(Math.max(m.clientX - dx, 0), innerWidth - 80)}px`;
      w.style.top = `${Math.min(Math.max(m.clientY - dy, 0), innerHeight - 70)}px`;
    };
    bar.onlostpointercapture = () => { bar.onpointermove = null; };
  };
});
const tick = () => { $('time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
tick(); setInterval(tick, 10000);
if (innerWidth > 700) openWin('about');

const board = $('#board'), msg = $('#msg'), flagBtn = $('#flag');
let cells, started, over, flagging = false;
const near = i => [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => {
  const x = i % 9 + dx, y = Math.floor(i / 9) + dy;
  return (dx || dy) && x >= 0 && x < 9 && y >= 0 && y < 9 ? y * 9 + x : -1;
})).filter(n => n >= 0);
const count = () => { $('#left').textContent = 10 - cells.filter(c => c.flag).length; };
function newGame() {
  board.innerHTML = '';
  started = over = false;
  msg.textContent = '';
  cells = Array.from({ length: 81 }, (_, i) => {
    const el = document.createElement('button');
    el.setAttribute('aria-label', `Row ${Math.floor(i / 9) + 1}, column ${i % 9 + 1}`);
    el.onclick = () => flagging ? mark(i) : reveal(i);
    el.oncontextmenu = e => { e.preventDefault(); mark(i); };
    board.append(el);
    return { el, mine: false, open: false, flag: false };
  });
  count();
}
function mark(i) {
  const c = cells[i];
  if (over || c.open) return;
  c.flag = !c.flag;
  c.el.textContent = c.flag ? '🚩' : '';
  count();
}
function reveal(i) {
  const c = cells[i];
  if (over || c.open || c.flag) return;
  if (!started) {
    // place mines after the first click, away from it
    const safe = [i, ...near(i)];
    for (let placed = 0; placed < 10;) {
      const n = Math.floor(Math.random() * 81);
      if (!cells[n].mine && !safe.includes(n)) { cells[n].mine = true; placed++; }
    }
    started = true;
  }
  c.open = true;
  c.el.classList.add('open');
  if (c.mine) {
    over = true;
    cells.filter(x => x.mine).forEach(x => { x.el.textContent = '💣'; });
    msg.textContent = 'Boom! You hit a mine.';
    return;
  }
  const n = near(i).filter(k => cells[k].mine).length;
  c.el.textContent = n || '';
  c.el.dataset.n = n;
  if (!n) near(i).forEach(reveal);
  if (!over && cells.filter(x => x.open).length === 71) { over = true; msg.textContent = 'You cleared the board!'; }
}
$('#new').onclick = newGame;
flagBtn.onclick = () => {
  flagging = !flagging;
  flagBtn.textContent = `Flag mode: ${flagging ? 'on' : 'off'}`;
  flagBtn.setAttribute('aria-pressed', flagging);
};
newGame();

const welcome = $('#welcome');
const enter = () => { welcome.hidden = true; };
welcome.onclick = enter;
welcome.focus();
setTimeout(enter, 3000);

// welcome screen
(() => {
  const login = $('#login'), user = $('#user');
  const behind = [$('#desk'), $('footer'), ...wins];
  function show() {
    login.className = '';
    login.hidden = false;
    user.disabled = false;
    $('small', user).textContent = 'Click to log in';
    behind.forEach(el => { el.inert = true; });
    user.focus();
  }
  function boot() {
    show();
    login.className = 'booting';
    setTimeout(() => { login.className = ''; user.focus(); }, 3000);
  }
  user.onclick = () => {
    user.disabled = true;
    $('small', user).textContent = 'Loading your settings…';
    login.className = 'busy';
    setTimeout(() => {
      login.className = 'busy done';
      behind.forEach(el => { el.inert = false; });
      setTimeout(() => { login.hidden = true; }, 1000);
    }, 3500);
  };
  $('#logoff').onclick = show;
  let skip = false;
  try { skip = JSON.parse(localStorage.getItem('settings')).skip; } catch {}
  if (!skip) boot();
})();

// paint
(() => {
  const canvas = $('#canvas'), ctx = canvas.getContext('2d');
  let last = null;
  const point = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
  };
  function line(to) {
    ctx.strokeStyle = $('#colour').value;
    ctx.lineWidth = $('#size').value;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...to); ctx.stroke();
    last = to;
  }
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); last = point(e); line(last); };
  canvas.onpointermove = e => { if (last) line(point(e)); };
  canvas.onpointerup = canvas.onpointercancel = () => { last = null; };
  $('#wipe').onclick = () => ctx.clearRect(0, 0, canvas.width, canvas.height);
})();

// terminal
(() => {
  const input = $('#cmd'), log = $('#term pre');
  const apps = wins.map(w => w.id);
  const replies = {
    help: 'whoami, skills, open <app>, clear\nApps: ' + apps.join(', '),
    whoami: 'Aarya Patel, software engineer in Toronto. Product Analyst at CMiC.',
    skills: 'Python, C#, JavaScript, SQL, React, Node.js, AWS, Azure, Docker'
  };
  input.onkeydown = e => {
    if (e.key !== 'Enter') return;
    const text = input.value.trim().toLowerCase();
    input.value = '';
    if (!text) return;
    if (text === 'clear') { log.textContent = ''; return; }
    const [name, arg] = text.split(' ');
    const found = name === 'open' && apps.includes(arg);
    log.textContent += `> ${text}\n${found ? 'Opening ' + arg : replies[text] || 'Unknown command. Type help.'}\n`;
    if (found) openWin(arg);
    $('#terminal .body').scrollTop = 1e6;
  };
})();

// settings
(() => {
  const defaults = { wall: 'blue', big: false, skip: false };
  let prefs = { ...defaults };
  try { prefs = { ...defaults, ...JSON.parse(localStorage.getItem('settings')) }; } catch {}
  function apply() {
    document.body.dataset.wall = prefs.wall;
    document.body.classList.toggle('big', prefs.big);
    $('#wp-' + prefs.wall).checked = true;
    $('#op-big').checked = prefs.big;
    $('#op-skip').checked = prefs.skip;
  }
  function save() {
    apply();
    try { localStorage.setItem('settings', JSON.stringify(prefs)); } catch {}
  }
  $('#settings .body').onchange = e => {
    prefs[e.target.name] = e.target.type === 'radio' ? e.target.value : e.target.checked;
    save();
  };
  $('#reset').onclick = () => { prefs = { ...defaults }; save(); };
  apply();
})();
