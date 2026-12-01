(() => {
  'use strict';
  const COLS = 10, ROWS = 20, CELL = 30;
  const COLORS = { I: '#45dce5', O: '#f5d052', T: '#ae85ff', S: '#65df88', Z: '#ff7181', J: '#628cff', L: '#ffad58' };
  const SHAPES = {
    I: [[0,1],[1,1],[2,1],[3,1]], O: [[1,0],[2,0],[1,1],[2,1]],
    T: [[1,0],[0,1],[1,1],[2,1]], S: [[1,0],[2,0],[0,1],[1,1]],
    Z: [[0,0],[1,0],[1,1],[2,1]], J: [[0,0],[0,1],[1,1],[2,1]], L: [[2,0],[0,1],[1,1],[2,1]]
  };
  const canvas = document.querySelector('#game-canvas'), ctx = canvas.getContext('2d');
  const nextCanvas = document.querySelector('#next-canvas'), nextCtx = nextCanvas.getContext('2d');
  const holdCanvas = document.querySelector('#hold-canvas'), holdCtx = holdCanvas.getContext('2d');
  const overlay = document.querySelector('#game-overlay');
  const $ = (s) => document.querySelector(s);
  let board, bag = [], queue = [], current = null, held = null, canHold = true;
  let score = 0, highScore = Number(localStorage.getItem('blockfall-high') || 0), lines = 0, level = 1;
  let active = false, paused = false, gameOver = false, lastTime = 0, fallTime = 0, raf = 0;
  $('#high-score').textContent = String(highScore).padStart(6, '0');

  function refillBag() {
    bag = Object.keys(SHAPES);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  function nextType() { if (!bag.length) refillBag(); return bag.pop(); }
  function makePiece(type) { return { type, x: 3, y: -1, cells: SHAPES[type].map(([x,y]) => [x,y]) }; }
  function ensureQueue() { while (queue.length < 5) queue.push(nextType()); }
  function collides(piece, dx = 0, dy = 0, cells = piece.cells) {
    return cells.some(([cx,cy]) => {
      const x = piece.x + cx + dx, y = piece.y + cy + dy;
      return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x]);
    });
  }
  function spawn() {
    ensureQueue(); current = makePiece(queue.shift()); ensureQueue(); canHold = true; drawPreviews();
    if (collides(current)) finishGame();
  }
  function startGame() {
    board = Array.from({length: ROWS}, () => Array(COLS).fill(null)); bag = []; queue = []; held = null;
    score = 0; lines = 0; level = 1; active = true; paused = false; gameOver = false; fallTime = 0; lastTime = 0;
    spawn(); updateStats(); hideOverlay(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function finishGame() {
    active = false; gameOver = true;
    showOverlay('GAME OVER', '게임 오버', '다시 도전해 최고 기록을 갱신해보세요.', '다시 시작');
  }
  function showOverlay(kicker, title, copy, action) {
    $('#overlay-kicker').textContent = kicker; $('#overlay-title').textContent = title;
    $('#overlay-copy').textContent = copy; $('#overlay-action').innerHTML = `${action} <span>→</span>`;
    overlay.classList.remove('hidden');
  }
  function hideOverlay() { overlay.classList.add('hidden'); }
  function pauseGame() {
    if (gameOver) return;
    if (!active && !paused) return;
    paused = !paused;
    if (paused) { showOverlay('PAUSED', '잠시 멈춤', '숨을 고르고 준비되면 다시 이어가세요.', '계속하기'); }
    else { hideOverlay(); lastTime = 0; raf = requestAnimationFrame(loop); }
  }
  function updateStats() {
    $('#score').textContent = String(score).padStart(6, '0');
    $('#high-score').textContent = String(highScore).padStart(6, '0');
    $('#level').textContent = String(level).padStart(2, '0');
    $('#lines').textContent = String(lines).padStart(2, '0');
  }
  function rememberScore() {
    if (score <= highScore) return;
    highScore = score; localStorage.setItem('blockfall-high', String(highScore)); updateStats();
    fetch('/api/high-score', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({score})}).catch(() => {});
  }
  function lockPiece() {
    for (const [cx,cy] of current.cells) {
      const x = current.x + cx, y = current.y + cy;
      if (y < 0) { finishGame(); return; }
      board[y][x] = current.type;
    }
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0;) {
      if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(COLS).fill(null)); cleared++; }
      else y--;
    }
    if (cleared) {
      score += ([0,100,300,500,800][cleared] || cleared * 250) * level;
      lines += cleared; level = Math.floor(lines / 10) + 1; rememberScore();
    }
    canHold = true; spawn(); updateStats();
  }
  function move(dx, dy = 0) {
    if (!active || paused || !current || collides(current, dx, dy)) return false;
    current.x += dx; current.y += dy; return true;
  }
  function rotate(direction = 1) {
    if (!active || paused || !current || current.type === 'O') return;
    const cells = current.cells.map(([x,y]) => direction > 0 ? [3-y,x] : [y,3-x]);
    for (const [dx,dy] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1],[-1,-1],[1,-1]]) {
      if (!collides(current, dx, dy, cells)) { current.cells = cells; current.x += dx; current.y += dy; break; }
    }
  }
  function softDrop() { if (move(0,1)) { score++; updateStats(); } else if (active && !paused) lockPiece(); }
  function hardDrop() {
    if (!active || paused) return;
    let distance = 0; while (!collides(current, 0, 1)) { current.y++; distance++; }
    score += distance * 2; lockPiece(); updateStats();
  }
  function holdPiece() {
    if (!active || paused || !canHold) return;
    const old = held; held = current.type;
    if (old) current = makePiece(old); else spawn();
    canHold = false; drawPreviews();
    if (collides(current)) finishGame();
  }
  function drawCell(context, x, y, size, color, ghost = false) {
    context.globalAlpha = ghost ? 0.23 : 1;
    context.fillStyle = color; context.fillRect(x*size+1, y*size+1, size-2, size-2);
    if (!ghost) { context.fillStyle = '#ffffff26'; context.fillRect(x*size+3,y*size+3,size-6,3); context.fillStyle = '#00000020'; context.fillRect(x*size+3,y*size+size-5,size-6,2); }
    context.globalAlpha = 1;
  }
  function drawMini(context, width, height, entries, cell = 20) {
    context.clearRect(0,0,width,height);
    entries.forEach((type, index) => {
      if (!type) return;
      const cells = SHAPES[type], minX = Math.min(...cells.map(c=>c[0])), maxX = Math.max(...cells.map(c=>c[0]));
      const minY = Math.min(...cells.map(c=>c[1])), maxY = Math.max(...cells.map(c=>c[1]));
      const w = (maxX-minX+1)*cell, h = (maxY-minY+1)*cell;
      const top = index * (height / Math.max(entries.length,1)) + (height / Math.max(entries.length,1)-h)/2;
      const left = (width-w)/2;
      cells.forEach(([x,y]) => drawCell(context, (left+(x-minX)*cell)/cell, (top+(y-minY)*cell)/cell, cell, COLORS[type]));
    });
  }
  function drawPreviews() {
    const box = nextCanvas.parentElement;
    const scale = Math.min(box.clientWidth / nextCanvas.width, box.clientHeight / nextCanvas.height, 1);
    nextCanvas.style.width = `${Math.floor(nextCanvas.width * scale)}px`;
    nextCanvas.style.height = `${Math.floor(nextCanvas.height * scale)}px`;
    drawMini(nextCtx, nextCanvas.width, nextCanvas.height, queue.slice(0,4), 24);
    drawMini(holdCtx, holdCanvas.width, holdCanvas.height, [held], 22);
    $('#empty-hold').classList.toggle('hidden', Boolean(held));
  }
  function render() {
    ctx.clearRect(0,0,canvas.width,canvas.height); ctx.fillStyle = '#0a101c'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle = '#ffffff08'; ctx.lineWidth = 1;
    for (let x=1;x<COLS;x++) { ctx.beginPath();ctx.moveTo(x*CELL+.5,0);ctx.lineTo(x*CELL+.5,canvas.height);ctx.stroke(); }
    for (let y=1;y<ROWS;y++) { ctx.beginPath();ctx.moveTo(0,y*CELL+.5);ctx.lineTo(canvas.width,y*CELL+.5);ctx.stroke(); }
    board?.forEach((row,y) => row.forEach((type,x) => { if (type) drawCell(ctx,x,y,CELL,COLORS[type]); }));
    if (!current) return;
    let ghostY = current.y; while (!collides(current,0,ghostY-current.y+1)) ghostY++;
    current.cells.forEach(([x,y]) => { if (ghostY+y>=0) drawCell(ctx,current.x+x,ghostY+y,CELL,COLORS[current.type],true); });
    current.cells.forEach(([x,y]) => { if (current.y+y>=0) drawCell(ctx,current.x+x,current.y+y,CELL,COLORS[current.type]); });
  }
  function loop(time) {
    if (!active || paused) return;
    const delta = lastTime ? Math.min(time-lastTime,100) : 0; lastTime = time; fallTime += delta;
    if (fallTime >= Math.max(80, 850 * Math.pow(0.82,level-1))) { fallTime = 0; if (!move(0,1)) lockPiece(); }
    render(); raf = requestAnimationFrame(loop);
  }
  function action(name) {
    switch(name) {
      case 'left': move(-1); break; case 'right': move(1); break; case 'down': softDrop(); break;
      case 'rotate': rotate(1); break; case 'rotate-left': rotate(-1); break; case 'drop': hardDrop(); break;
      case 'hold': holdPiece(); break; case 'pause': pauseGame(); break;
    }
    render();
  }
  document.addEventListener('keydown', (event) => {
    if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','Shift'].includes(event.key)) event.preventDefault();
    if (event.repeat && ['ArrowUp',' ','c','C','Shift','p','P','Escape','r','R','z','Z','x','X'].includes(event.key)) return;
    switch(event.key) {
      case 'ArrowLeft': action('left'); break; case 'ArrowRight': action('right'); break;
      case 'ArrowDown': action('down'); break; case 'ArrowUp': case 'x': case 'X': action('rotate'); break;
      case 'z': case 'Z': action('rotate-left'); break; case ' ': action('drop'); break;
      case 'c': case 'C': case 'Shift': action('hold'); break;
      case 'p': case 'P': case 'Escape': action('pause'); break; case 'r': case 'R': startGame(); break;
    }
  });
  document.querySelectorAll('[data-action]').forEach(button => {
    let timer = 0;
    const name = button.dataset.action;
    const press = (event) => { event.preventDefault(); action(name); if (['left','right','down'].includes(name)) timer = window.setInterval(() => action(name), 105); };
    const release = () => { clearInterval(timer); timer = 0; };
    button.addEventListener('pointerdown', press); button.addEventListener('pointerup', release);
    button.addEventListener('pointerleave', release); button.addEventListener('pointercancel', release);
  });
  $('#restart-button').addEventListener('click', startGame);
  $('#pause-button').addEventListener('click', () => action('pause'));
  $('#overlay-action').addEventListener('click', () => { if (paused) pauseGame(); else startGame(); });
  const dialog = $('#help-dialog');
  $('#help-button').addEventListener('click', () => dialog.showModal());
  $('#hold-help-button').addEventListener('click', () => dialog.showModal());
  $('#footer-help').addEventListener('click', () => dialog.showModal());
  document.addEventListener('visibilitychange', () => { if (document.hidden && active && !paused) pauseGame(); });
  fetch('/api/high-score').then(r => r.ok ? r.json() : null).then(data => {
    if (data && data.score > highScore) { highScore = data.score; localStorage.setItem('blockfall-high', String(highScore)); updateStats(); }
  }).catch(() => {});
  board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  drawPreviews(); updateStats(); render();
})();
