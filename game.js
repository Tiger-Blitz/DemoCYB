const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const messageEl = document.getElementById("message");
const restartBtn = document.getElementById("restart");

const state = {
  running: false,
  score: 0,
  lives: 3,
  paddle: { w: 140, h: 14, x: canvas.width / 2 - 70, y: canvas.height - 34, speed: 9 },
  ball: { x: canvas.width / 2, y: canvas.height - 50, r: 8, vx: 4, vy: -4 },
  keys: { left: false, right: false },
  bricks: [],
};

const brickLayout = { rows: 6, cols: 12, w: 66, h: 22, pad: 8, ox: 28, oy: 60 };
const neon = ["#00e5ff", "#44ff88", "#ff2e88", "#ffc857", "#7c5cff", "#ff7f50"];

function resetBricks() {
  state.bricks = [];
  for (let r = 0; r < brickLayout.rows; r++) {
    for (let c = 0; c < brickLayout.cols; c++) {
      state.bricks.push({
        x: brickLayout.ox + c * (brickLayout.w + brickLayout.pad),
        y: brickLayout.oy + r * (brickLayout.h + brickLayout.pad),
        w: brickLayout.w,
        h: brickLayout.h,
        alive: true,
        color: neon[r % neon.length],
      });
    }
  }
}

function resetBall() {
  state.ball.x = state.paddle.x + state.paddle.w / 2;
  state.ball.y = state.paddle.y - 10;
  state.ball.vx = 4 * (Math.random() > 0.5 ? 1 : -1);
  state.ball.vy = -4;
  state.running = false;
  messageEl.textContent = "Appuie sur Espace pour relancer";
}

function resetGame() {
  state.score = 0;
  state.lives = 3;
  state.paddle.x = canvas.width / 2 - state.paddle.w / 2;
  resetBricks();
  resetBall();
  updateHud();
  messageEl.textContent = "Appuie sur Espace pour commencer";
}

function updateHud() {
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, "#081838");
  g.addColorStop(1, "#020615");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(0, 229, 255, ${Math.random() * 0.3})`;
    ctx.fillRect((i * 83) % canvas.width, (i * 47) % canvas.height, 2, 2);
  }
}

function drawPaddle() {
  ctx.fillStyle = "#00e5ff";
  ctx.shadowBlur = 14;
  ctx.shadowColor = "#00e5ff";
  ctx.fillRect(state.paddle.x, state.paddle.y, state.paddle.w, state.paddle.h);
  ctx.shadowBlur = 0;
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2);
  ctx.fillStyle = "#ff2e88";
  ctx.shadowBlur = 16;
  ctx.shadowColor = "#ff2e88";
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawBricks() {
  state.bricks.forEach((b) => {
    if (!b.alive) return;
    ctx.fillStyle = b.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.shadowBlur = 0;
  });
}

function movePaddle() {
  if (state.keys.left) state.paddle.x -= state.paddle.speed;
  if (state.keys.right) state.paddle.x += state.paddle.speed;
  state.paddle.x = Math.max(0, Math.min(canvas.width - state.paddle.w, state.paddle.x));
}

function collideBallPaddle() {
  const p = state.paddle;
  const b = state.ball;
  if (b.y + b.r >= p.y && b.y - b.r <= p.y + p.h && b.x >= p.x && b.x <= p.x + p.w && b.vy > 0) {
    const hit = (b.x - (p.x + p.w / 2)) / (p.w / 2);
    b.vx = hit * 6;
    b.vy = -Math.abs(b.vy);
  }
}

function collideBallWalls() {
  const b = state.ball;
  if (b.x - b.r <= 0 || b.x + b.r >= canvas.width) b.vx *= -1;
  if (b.y - b.r <= 0) b.vy *= -1;

  if (b.y - b.r > canvas.height) {
    state.lives -= 1;
    updateHud();
    if (state.lives <= 0) {
      state.running = false;
      messageEl.textContent = "Perdu 💀 — Recommence !";
      return;
    }
    resetBall();
  }
}

function collideBallBricks() {
  const b = state.ball;
  for (const brick of state.bricks) {
    if (!brick.alive) continue;
    if (b.x + b.r > brick.x && b.x - b.r < brick.x + brick.w && b.y + b.r > brick.y && b.y - b.r < brick.y + brick.h) {
      brick.alive = false;
      b.vy *= -1;
      state.score += 10;
      updateHud();
      if (state.bricks.every((x) => !x.alive)) {
        state.running = false;
        messageEl.textContent = "Victoire ⚡ Niveau nettoyé !";
      }
      break;
    }
  }
}

function tick() {
  drawBackground();
  movePaddle();

  if (!state.running) {
    state.ball.x = state.paddle.x + state.paddle.w / 2;
    state.ball.y = state.paddle.y - 10;
  } else {
    state.ball.x += state.ball.vx;
    state.ball.y += state.ball.vy;
    collideBallWalls();
    collideBallPaddle();
    collideBallBricks();
  }

  drawBricks();
  drawPaddle();
  drawBall();
  requestAnimationFrame(tick);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") state.keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") state.keys.right = true;
  if (e.code === "Space" && state.lives > 0) {
    state.running = true;
    messageEl.textContent = "";
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") state.keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") state.keys.right = false;
});

restartBtn.addEventListener("click", resetGame);

resetGame();
requestAnimationFrame(tick);
