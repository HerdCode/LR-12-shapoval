(() => {
  // Видаляємо попередній екземпляр, якщо скрипт запускається повторно
  const oldCanvas = document.getElementById('ai-maze-canvas');
  if (oldCanvas) oldCanvas.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'ai-maze-canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    zIndex: '999999',
    pointerEvents: 'none',
    backgroundColor: 'rgba(13, 17, 23, 0.92)'
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const cellSize = 32;
  let cols, rows, grid, stack, current, animationId, resetTimeout;
  let isFinished = false;

  class Cell {
    constructor(c, r) {
      this.c = c;
      this.r = r;
      // Стіни: [верхня, права, нижня, ліва]
      this.walls = [true, true, true, true];
      this.visited = false;
    }

    checkNeighbors() {
      const neighbors = [];
      const top = getCell(this.c, this.r - 1);
      const right = getCell(this.c + 1, this.r);
      const bottom = getCell(this.c, this.r + 1);
      const left = getCell(this.c - 1, this.r);

      if (top && !top.visited) neighbors.push(top);
      if (right && !right.visited) neighbors.push(right);
      if (bottom && !bottom.visited) neighbors.push(bottom);
      if (left && !left.visited) neighbors.push(left);

      if (neighbors.length > 0) {
        const randIndex = Math.floor(Math.random() * neighbors.length);
        return neighbors[randIndex];
      }
      return undefined;
    }

    draw(offsetX, offsetY) {
      const x = offsetX + this.c * cellSize;
      const y = offsetY + this.r * cellSize;

      if (this.visited) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fillRect(x, y, cellSize, cellSize);
      }

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';

      ctx.beginPath();
      if (this.walls[0]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + cellSize, y);
      }
      if (this.walls[1]) {
        ctx.moveTo(x + cellSize, y);
        ctx.lineTo(x + cellSize, y + cellSize);
      }
      if (this.walls[2]) {
        ctx.moveTo(x + cellSize, y + cellSize);
        ctx.lineTo(x, y + cellSize);
      }
      if (this.walls[3]) {
        ctx.moveTo(x, y + cellSize);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    highlight(offsetX, offsetY, color) {
      const x = offsetX + this.c * cellSize;
      const y = offsetY + this.r * cellSize;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 15;
      ctx.fillRect(x + 4, y + 4, cellSize - 8, cellSize - 8);
      ctx.shadowBlur = 0;
    }
  }

  function getCell(c, r) {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return undefined;
    return grid[c + r * cols];
  }

  function removeWalls(a, b) {
    const dx = a.c - b.c;
    if (dx === 1) {
      a.walls[3] = false;
      b.walls[1] = false;
    } else if (dx === -1) {
      a.walls[1] = false;
      b.walls[3] = false;
    }

    const dy = a.r - b.r;
    if (dy === 1) {
      a.walls[0] = false;
      b.walls[2] = false;
    } else if (dy === -1) {
      a.walls[2] = false;
      b.walls[0] = false;
    }
  }

  function initMaze() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    cols = Math.floor((canvas.width - 80) / cellSize);
    rows = Math.floor((canvas.height - 100) / cellSize);
    grid = [];
    stack = [];
    isFinished = false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        grid.push(new Cell(c, r));
      }
    }

    current = grid[0];
    current.visited = true;
  }

  function step() {
    // Робимо по 3 кроки за кадр для оптимальної швидкості анімації
    for (let i = 0; i < 3; i++) {
      const next = current.checkNeighbors();
      if (next) {
        next.visited = true;
        stack.push(current);
        removeWalls(current, next);
        current = next;
      } else if (stack.length > 0) {
        current = stack.pop();
      } else {
        isFinished = true;
        break;
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const offsetX = Math.floor((canvas.width - cols * cellSize) / 2);
    const offsetY = Math.floor((canvas.height - rows * cellSize) / 2) + 15;

    for (let i = 0; i < grid.length; i++) {
      grid[i].draw(offsetX, offsetY);
    }

    // Підсвічуємо шлях у стеку
    for (let i = 0; i < stack.length; i++) {
      stack[i].highlight(offsetX, offsetY, 'rgba(0, 245, 212, 0.22)');
    }

    if (!isFinished) {
      current.highlight(offsetX, offsetY, '#00f5d4');
      step();
    } else {
      // Старт та фініш лабіринту
      grid[0].highlight(offsetX, offsetY, '#22c55e');
      grid[grid.length - 1].highlight(offsetX, offsetY, '#f43f5e');
    }

    // HUD-інформація вгорі
    const visitedCount = grid.filter(c => c.visited).length;
    const progress = Math.round((visitedCount / grid.length) * 100);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 14px monospace';
    ctx.fillText(
      `[AI Maze Generator | DFS Backtracker] Progress: ${progress}% | Grid: ${cols}x${rows} | Press ESC to close`,
      offsetX,
      offsetY - 14
    );

    if (!isFinished) {
      animationId = requestAnimationFrame(render);
    } else {
      resetTimeout = setTimeout(() => {
        initMaze();
        animationId = requestAnimationFrame(render);
      }, 2500);
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      cancelAnimationFrame(animationId);
      clearTimeout(resetTimeout);
      canvas.remove();
      window.removeEventListener('keydown', onKeyDown);
    }
  };

  window.addEventListener('keydown', onKeyDown);
  initMaze();
  render();
  console.log('%c[Maze Generator] Лабіринт запущено! Натисніть ESC для закриття.', 'color: #00f5d4; font-weight: bold;');
})();
