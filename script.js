(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const distanceEl = document.getElementById("distance");
  const bestDistanceEl = document.getElementById("best-distance");
  const staminaFillEl = document.getElementById("stamina-fill");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlaySubtitleEl = document.getElementById("overlay-subtitle");
  const startBtn = document.getElementById("start-btn");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GROUND_HEIGHT = 56;

  const STATE = {
    START: "start",
    PLAYING: "playing",
    GAMEOVER: "gameover",
  };

  let gameState = STATE.START;
  let lastTime = 0;
  let distance = 0;
  let bestDistance = Number(localStorage.getItem("bird_migration_best") || 0);
  bestDistanceEl.textContent = Math.floor(bestDistance);

  const bird = {
    x: 160,
    y: HEIGHT * 0.45,
    vy: 0,
    radius: 16,
    gravity: 980,
    flapStrength: -340,
    stamina: 100,
    maxStamina: 100,
    wingPhase: 0,
  };

  let scrollSpeed = 220;
  let spawnTimer = 0;
  let collectibleTimer = 0;
  let bgOffset = 0;

  const obstacles = [];
  const collectibles = [];
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (WIDTH / 6) * i + Math.random() * 60,
    y: 50 + Math.random() * 180,
    scale: 0.7 + Math.random() * 0.6,
    speed: 25 + Math.random() * 25,
  }));

  function resetGame() {
    bird.y = HEIGHT * 0.45;
    bird.vy = 0;
    bird.stamina = bird.maxStamina;
    bird.wingPhase = 0;

    distance = 0;
    scrollSpeed = 220;
    spawnTimer = 1.2;
    collectibleTimer = 1.8;
    obstacles.length = 0;
    collectibles.length = 0;

    updateHUD();
  }

  function startGame() {
    resetGame();
    gameState = STATE.PLAYING;
    overlayEl.classList.add("hidden");
  }

  function endGame(reason) {
    gameState = STATE.GAMEOVER;
    if (distance > bestDistance) {
      bestDistance = distance;
      localStorage.setItem("bird_migration_best", String(Math.floor(bestDistance)));
      bestDistanceEl.textContent = Math.floor(bestDistance);
    }

    overlayTitleEl.textContent = "Migration Ended";
    overlaySubtitleEl.textContent = `${reason} You flew ${Math.floor(distance)} km.`;
    startBtn.textContent = "Fly Again";
    overlayEl.classList.remove("hidden");
  }

  function flap() {
    if (gameState !== STATE.PLAYING) return;
    if (bird.stamina <= 0) return;
    bird.vy = bird.flapStrength;
    bird.stamina = Math.max(0, bird.stamina - 2.5);
  }

  function spawnObstacle() {
    const isStorm = Math.random() < 0.6;
    if (isStorm) {
      obstacles.push({
        type: "storm",
        x: WIDTH + 60,
        y: 60 + Math.random() * (HEIGHT - GROUND_HEIGHT - 160),
        width: 78,
        height: 46,
      });
    } else {
      const peakHeight = 90 + Math.random() * 110;
      obstacles.push({
        type: "peak",
        x: WIDTH + 60,
        y: HEIGHT - GROUND_HEIGHT - peakHeight,
        width: 70,
        height: peakHeight,
      });
    }
  }

  function spawnCollectible() {
    collectibles.push({
      x: WIDTH + 40,
      y: 70 + Math.random() * (HEIGHT - GROUND_HEIGHT - 140),
      radius: 10,
    });
  }

  function updateHUD() {
    distanceEl.textContent = Math.floor(distance);
    staminaFillEl.style.width = `${Math.max(0, (bird.stamina / bird.maxStamina) * 100)}%`;
  }

  function update(dt) {
    bgOffset = (bgOffset + scrollSpeed * 0.35 * dt) % WIDTH;

    for (const cloud of clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -120) {
        cloud.x = WIDTH + 120;
        cloud.y = 40 + Math.random() * 190;
      }
    }

    if (gameState !== STATE.PLAYING) return;

    // Progress distance and difficulty
    distance += (scrollSpeed * dt) / 25;
    scrollSpeed = Math.min(380, 220 + distance * 0.35);

    // Bird physics
    bird.vy += bird.gravity * dt;
    bird.y += bird.vy * dt;
    bird.wingPhase += dt * 12;

    // Passive stamina drain
    bird.stamina = Math.max(0, bird.stamina - 3.2 * dt);

    if (bird.y - bird.radius < 0) {
      bird.y = bird.radius;
      bird.vy = 0;
    }

    if (bird.y + bird.radius >= HEIGHT - GROUND_HEIGHT) {
      endGame("You hit the ground!");
      return;
    }

    if (bird.stamina <= 0) {
      endGame("You ran out of stamina!");
      return;
    }

    // Spawn obstacles and berries
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = Math.max(0.85, 1.8 - distance * 0.002);
    }

    collectibleTimer -= dt;
    if (collectibleTimer <= 0) {
      spawnCollectible();
      collectibleTimer = 1.6 + Math.random() * 1.4;
    }

    // Update obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= scrollSpeed * dt;

      if (obs.x + obs.width < -20) {
        obstacles.splice(i, 1);
        continue;
      }

      if (circleRectCollide(bird.x, bird.y, bird.radius - 2, obs.x, obs.y, obs.width, obs.height)) {
        endGame(obs.type === "storm" ? "Caught in a storm cloud!" : "Crashed into a mountain peak!");
        return;
      }
    }

    // Update collectibles
    for (let i = collectibles.length - 1; i >= 0; i--) {
      const item = collectibles[i];
      item.x -= scrollSpeed * dt;

      if (item.x + item.radius < -20) {
        collectibles.splice(i, 1);
        continue;
      }

      const dx = bird.x - item.x;
      const dy = bird.y - item.y;
      if (Math.hypot(dx, dy) < bird.radius + item.radius) {
        bird.stamina = Math.min(bird.maxStamina, bird.stamina + 22);
        collectibles.splice(i, 1);
      }
    }

    updateHUD();
  }

  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grad.addColorStop(0, "#0284c7");
    grad.addColorStop(0.65, "#7dd3fc");
    grad.addColorStop(1, "#bae6fd");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Sun
    ctx.fillStyle = "rgba(253, 224, 71, 0.9)";
    ctx.beginPath();
    ctx.arc(WIDTH - 110, 90, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawClouds() {
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(22, -6, 26, 0, Math.PI * 2);
      ctx.arc(48, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGround() {
    const y = HEIGHT - GROUND_HEIGHT;
    ctx.fillStyle = "#15803d";
    ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);

    ctx.fillStyle = "#22c55e";
    ctx.fillRect(0, y, WIDTH, 8);
  }

  function drawObstacles() {
    for (const obs of obstacles) {
      if (obs.type === "storm") {
        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 20);
        ctx.fill();

        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.width * 0.48, obs.y + obs.height - 6);
        ctx.lineTo(obs.x + obs.width * 0.4, obs.y + obs.height + 10);
        ctx.lineTo(obs.x + obs.width * 0.56, obs.y + obs.height + 10);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y + obs.height);
        ctx.lineTo(obs.x + obs.width * 0.5, obs.y);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawCollectibles() {
    for (const item of collectibles) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.ellipse(item.x + 2, item.y - item.radius, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    const tilt = Math.max(-0.45, Math.min(0.5, bird.vy / 500));
    ctx.rotate(tilt);

    // Body
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.ellipse(0, 0, bird.radius + 4, bird.radius - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing
    const wingY = Math.sin(bird.wingPhase) * 8;
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.ellipse(-4, wingY, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.moveTo(bird.radius + 2, -4);
    ctx.lineTo(bird.radius + 14, 0);
    ctx.lineTo(bird.radius + 2, 4);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(8, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render() {
    drawSky();
    drawClouds();
    drawObstacles();
    drawCollectibles();
    drawGround();
    drawBird();
  }

  function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  // Input handlers
  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (gameState === STATE.START || gameState === STATE.GAMEOVER) {
        startGame();
      } else {
        flap();
      }
    }
  });

  canvas.addEventListener("pointerdown", () => {
    flap();
  });

  startBtn.addEventListener("click", startGame);

  requestAnimationFrame(gameLoop);
})();
