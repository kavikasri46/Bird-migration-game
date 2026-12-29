(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const levelEl = document.getElementById("level");
  const scoreEl = document.getElementById("score");
  const timerEl = document.getElementById("timer");
  const checkpointsEl = document.getElementById("checkpoints");
  const distanceEl = document.getElementById("distance");
  const bestDistanceEl = document.getElementById("best-distance");
  const flockCountEl = document.getElementById("flock-count");
  const staminaFillEl = document.getElementById("stamina-fill");
  const pauseBtn = document.getElementById("pause-btn");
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
    PAUSED: "paused",
    LEVEL_COMPLETE: "level_complete",
    ARRIVING: "arriving",
    GAMEOVER: "gameover",
  };

  const LEVELS = {
    1: {
      targetDistance: 300,
      baseSpeed: 220,
      minSpawn: 0.9,
      routeSpan: 960,
      checkpoints: [
        { x: 0, y: 240, label: "North Ridge", reached: false },
        { x: 240, y: 150, label: "Cloud Pass", reached: false },
        { x: 480, y: 290, label: "Valley Bend", reached: false },
        { x: 720, y: 170, label: "Sunlit Peak", reached: false },
        { x: 960, y: 250, label: "South Haven", reached: false },
      ],
    },
    2: {
      targetDistance: 750,
      baseSpeed: 265,
      minSpawn: 0.72,
      routeSpan: 1440,
      checkpoints: [
        { x: 0, y: 260, label: "Frost Gate", reached: false },
        { x: 205, y: 120, label: "High Gale", reached: false },
        { x: 410, y: 330, label: "Deep Gorge", reached: false },
        { x: 615, y: 140, label: "Storm Crest", reached: false },
        { x: 820, y: 300, label: "Misty Crossing", reached: false },
        { x: 1030, y: 130, label: "Eagle Spire", reached: false },
        { x: 1235, y: 280, label: "Warm Current", reached: false },
        { x: 1440, y: 200, label: "Winter Sanctuary", reached: false },
      ],
    },
    3: {
      targetDistance: 1250,
      baseSpeed: 300,
      minSpawn: 0.58,
      routeSpan: 1680,
      checkpoints: [
        { x: 0, y: 250, label: "Thunder Gate", reached: false },
        { x: 210, y: 130, label: "Dark Squall", reached: false },
        { x: 420, y: 310, label: "Lightning Valley", reached: false },
        { x: 630, y: 140, label: "Tempest Peak", reached: false },
        { x: 840, y: 290, label: "Gale Strait", reached: false },
        { x: 1050, y: 125, label: "Iron Ridge", reached: false },
        { x: 1260, y: 305, label: "Cloudbreak", reached: false },
        { x: 1470, y: 160, label: "Dawn Horizon", reached: false },
        { x: 1680, y: 220, label: "Southern Haven", reached: false },
      ],
    },
    4: {
      targetDistance: 1800,
      baseSpeed: 325,
      minSpawn: 0.52,
      minSurvivors: 3,
      routeSpan: 1920,
      checkpoints: [
        { x: 0, y: 230, label: "Canyon Entry", reached: false },
        { x: 240, y: 125, label: "Wind Shear", reached: false },
        { x: 480, y: 315, label: "Crag Pass", reached: false },
        { x: 720, y: 135, label: "Frost Spire", reached: false },
        { x: 960, y: 295, label: "Cloud Gate", reached: false },
        { x: 1200, y: 120, label: "High Summit", reached: false },
        { x: 1440, y: 300, label: "Valley Floor", reached: false },
        { x: 1680, y: 155, label: "Sunbreak", reached: false },
        { x: 1920, y: 220, label: "Haven Border", reached: false },
      ],
    },
    5: {
      targetDistance: 2400,
      baseSpeed: 350,
      minSpawn: 0.48,
      minSurvivors: 3,
      routeSpan: 2160,
      checkpoints: [
        { x: 0, y: 240, label: "Final Leg", reached: false },
        { x: 270, y: 120, label: "Skyline", reached: false },
        { x: 540, y: 320, label: "Gale Rift", reached: false },
        { x: 810, y: 130, label: "Star Peak", reached: false },
        { x: 1080, y: 295, label: "Golden Bay", reached: false },
        { x: 1350, y: 140, label: "Warm Winds", reached: false },
        { x: 1620, y: 280, label: "Palm Coast", reached: false },
        { x: 1890, y: 165, label: "Nesting Point", reached: false },
        { x: 2160, y: 210, label: "Grand Sanctuary", reached: false },
      ],
    },
  };

  let currentLevel = 1;
  let unlockedLevel = Number(localStorage.getItem("bird_migration_unlocked_level") || 1);
  let gameState = STATE.START;
  let lastTime = 0;
  let score = 0;
  let elapsedTime = 0;
  let distance = 0;
  let bestDistance = Number(localStorage.getItem("bird_migration_best") || 0);
  bestDistanceEl.textContent = Math.floor(bestDistance);

  const bird = {
    x: 160,
    y: HEIGHT * 0.45,
    vx: 0,
    vy: 0,
    radius: 16,
    moveSpeed: 320,
    gravity: 680,
    flapStrength: -310,
    stamina: 100,
    maxStamina: 100,
    wingPhase: 0,
  };

  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  const pointer = {
    active: false,
    targetX: 160,
    targetY: HEIGHT * 0.45,
  };

  let scrollSpeed = 220;
  let spawnTimer = 0;
  let collectibleTimer = 0;
  let safeZoneTimer = 4.5;
  let windZoneTimer = 3.2;
  let farMountainOffset = 0;
  let midMountainOffset = 0;
  let hillOffset = 0;
  let treeOffset = 0;
  let routeOffset = 0;
  let lightningAlpha = 0;
  let lightningTimer = 3.5;
  let arrivalTimer = 0;
  let sanctuaryX = WIDTH + 40;

  const raindrops = Array.from({ length: 70 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    len: 10 + Math.random() * 12,
    speed: 420 + Math.random() * 200,
  }));

  let routeCheckpoints = LEVELS[1].checkpoints.map((cp) => ({ ...cp }));
  let ROUTE_SPAN = LEVELS[1].routeSpan;

  const flockOffsets = [
    { dx: -38, dy: -26, scale: 0.78, phaseOffset: 0.25 },
    { dx: -42, dy: 28, scale: 0.76, phaseOffset: 0.5 },
    { dx: -76, dy: -50, scale: 0.72, phaseOffset: 0.75 },
    { dx: -80, dy: 52, scale: 0.7, phaseOffset: 1.0 },
    { dx: -112, dy: -72, scale: 0.66, phaseOffset: 1.25 },
  ];

  const flock = flockOffsets.map((cfg) => ({
    x: bird.x + cfg.dx,
    y: bird.y + cfg.dy,
    vy: 0,
    dx: cfg.dx,
    dy: cfg.dy,
    scale: cfg.scale,
    phaseOffset: cfg.phaseOffset,
    wingPhase: cfg.phaseOffset,
    alive: true,
  }));
  const obstacles = [];
  const collectibles = [];
  const safeZones = [];
  const windZones = [];
  const passageCheckpoints = [];
  const floatingTexts = [];
  const clouds = Array.from({ length: 7 }, (_, i) => ({
    x: (WIDTH / 7) * i + Math.random() * 60,
    y: 45 + Math.random() * 170,
    scale: 0.65 + Math.random() * 0.65,
    speed: 18 + Math.random() * 24,
    opacity: 0.55 + Math.random() * 0.3,
  }));

  function loadLevel(lvl) {
    currentLevel = lvl;
    const cfg = LEVELS[lvl];
    ROUTE_SPAN = cfg.routeSpan;
    routeCheckpoints = cfg.checkpoints.map((cp) => ({ ...cp, reached: false }));
    routeOffset = 0;
    scrollSpeed = cfg.baseSpeed;
    obstacles.length = 0;
    collectibles.length = 0;
    safeZones.length = 0;
    bird.stamina = bird.maxStamina;
    updateHUD();
  }

  function resetGame() {
    bird.x = 160;
    bird.y = HEIGHT * 0.45;
    bird.vx = 0;
    bird.vy = 0;
    bird.stamina = bird.maxStamina;
    bird.wingPhase = 0;
    pointer.active = false;

    for (const member of flock) {
      member.x = bird.x + member.dx;
      member.y = bird.y + member.dy;
      member.vy = 0;
      member.wingPhase = member.phaseOffset;
      member.alive = true;
    }

    distance = 0;
    score = 0;
    elapsedTime = 0;
    spawnTimer = 1.2;
    collectibleTimer = 1.8;
    safeZoneTimer = 4.5;
    floatingTexts.length = 0;
    loadLevel(1);
  }

  function startGame() {
    if (gameState === STATE.PAUSED) {
      gameState = STATE.PLAYING;
      overlayEl.classList.add("hidden");
      pauseBtn.textContent = "Pause";
      return;
    }
    if (gameState === STATE.LEVEL_COMPLETE) {
      loadLevel(currentLevel + 1);
      gameState = STATE.PLAYING;
      overlayEl.classList.add("hidden");
      return;
    }
    resetGame();
    gameState = STATE.PLAYING;
    pauseBtn.textContent = "Pause";
    overlayEl.classList.add("hidden");
  }

  function togglePause() {
    if (gameState === STATE.PLAYING) {
      gameState = STATE.PAUSED;
      overlayTitleEl.textContent = "Game Paused";
      overlaySubtitleEl.textContent = `Level ${currentLevel} • Score: ${score} pts • Take a breather before continuing.`;
      startBtn.textContent = "Resume";
      pauseBtn.textContent = "Resume";
      overlayEl.classList.remove("hidden");
    } else if (gameState === STATE.PAUSED) {
      startGame();
    }
  }

  function completeLevel() {
    const survivingCount = 1 + flock.filter((m) => m.alive).length;
    const minSurvivors = LEVELS[currentLevel].minSurvivors || (currentLevel === 3 ? 2 : 1);

    if (survivingCount < minSurvivors) {
      endGame(`Level ${currentLevel} requires at least ${minSurvivors} surviving birds!`);
      return;
    }

    const survivalBonus = survivingCount * 50;
    score += survivalBonus;
    updateHUD();

    if (currentLevel < 5) {
      const nextLevel = currentLevel + 1;
      if (nextLevel > unlockedLevel) {
        unlockedLevel = nextLevel;
        localStorage.setItem("bird_migration_unlocked_level", String(unlockedLevel));
      }
      gameState = STATE.LEVEL_COMPLETE;
      overlayTitleEl.textContent = `Level ${currentLevel} Complete!`;
      overlaySubtitleEl.textContent =
        nextLevel === 3
          ? `Survival bonus: +${survivalBonus} pts! Level 3 unlocked—brace for stormy skies!`
          : `Survival bonus: +${survivalBonus} pts! Level ${nextLevel} unlocked!`;
      startBtn.textContent = `Start Level ${nextLevel}`;
      overlayEl.classList.remove("hidden");
    } else {
      gameState = STATE.ARRIVING;
      arrivalTimer = 0;
      sanctuaryX = WIDTH - 280;
      obstacles.length = 0;
      windZones.length = 0;
    }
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
    if (gameState === STATE.ARRIVING) {
      arrivalTimer += dt;
      const landingX = sanctuaryX + 140;
      const landingY = HEIGHT - GROUND_HEIGHT - bird.radius - 4;
      bird.x += (landingX - bird.x) * Math.min(1, 2.5 * dt);
      bird.y += (landingY - bird.y) * Math.min(1, 2.5 * dt);
      bird.vx = 0;
      bird.vy = (landingY - bird.y) * 2;
      bird.wingPhase += dt * 7;

      for (let i = 0; i < flock.length; i++) {
        const member = flock[i];
        if (!member.alive) continue;
        const targetX = landingX - 36 - i * 24;
        const targetY = HEIGHT - GROUND_HEIGHT - bird.radius * member.scale - 4;
        member.x += (targetX - member.x) * Math.min(1, 2.5 * dt);
        member.y += (targetY - member.y) * Math.min(1, 2.5 * dt);
        member.vy = (targetY - member.y) * 2;
        member.wingPhase = bird.wingPhase + member.phaseOffset;
      }

      if (arrivalTimer >= 2.4) {
        const survivingCount = 1 + flock.filter((m) => m.alive).length;
        const survivalBonus = survivingCount * 50;
        gameState = STATE.GAMEOVER;
        if (distance > bestDistance) {
          bestDistance = distance;
          localStorage.setItem("bird_migration_best", String(Math.floor(bestDistance)));
          bestDistanceEl.textContent = Math.floor(bestDistance);
        }
        overlayTitleEl.textContent = "Migration Complete!";
        overlaySubtitleEl.textContent = `All 5 levels cleared! ${survivingCount} birds landed safely at the Grand Sanctuary. Final Score: ${score} pts (+${survivalBonus} survival bonus).`;
        startBtn.textContent = "Play Again";
        overlayEl.classList.remove("hidden");
      }
      return;
    }

    if (gameState !== STATE.PLAYING) return;

    elapsedTime += dt;
    if (bird.stamina <= 0) return;
    bird.vy = bird.flapStrength;
    bird.wingPhase = 0;
    bird.stamina = Math.max(0, bird.stamina - 2.5);
  }

  function spawnObstacle() {
    const roll = Math.random();
    if (roll < 0.35) {
      // Narrow safe passage between upper and lower storm hazards
      const gapHeight = currentLevel === 1 ? 135 : currentLevel === 2 ? 120 : 110;
      const minGapY = 60;
      const maxGapY = HEIGHT - GROUND_HEIGHT - gapHeight - 50;
      const gapY = minGapY + Math.random() * Math.max(20, maxGapY - minGapY);

      obstacles.push({
        type: "storm",
        x: WIDTH + 60,
        y: Math.max(10, gapY - 64),
        baseY: Math.max(10, gapY - 64),
        ampY: 8,
        freq: 1.4,
        phase: 0,
        width: 82,
        height: 54,
      });

      obstacles.push({
        type: "storm",
        x: WIDTH + 60,
        y: gapY + gapHeight,
        baseY: gapY + gapHeight,
        ampY: 8,
        freq: 1.4,
        phase: Math.PI,
        width: 82,
        height: 54,
      });
    } else if (roll < 0.6) {
      // Mountain barrier pair with a safe passage for the entire flock
      const gapHeight = currentLevel === 1 ? 140 : currentLevel === 5 ? 104 : 125;
      const minGapY = 75;
      const maxGapY = HEIGHT - GROUND_HEIGHT - gapHeight - 75;
      const gapY = minGapY + Math.random() * Math.max(20, maxGapY - minGapY);

      obstacles.push({
        type: "upper_peak",
        x: WIDTH + 60,
        y: 0,
        width: 76,
        height: gapY,
      });

      obstacles.push({
        type: "peak",
        x: WIDTH + 60,
        y: gapY + gapHeight,
        width: 76,
        height: HEIGHT - GROUND_HEIGHT - (gapY + gapHeight),
      });

      passageCheckpoints.push({
        x: WIDTH + 60 + 38,
        y: gapY + gapHeight * 0.5,
        radius: 20,
        cleared: false,
      });

      // In Level 5, pair mountain barriers with a moving storm cloud ahead
      if (currentLevel === 5) {
        const stormY = Math.max(60, Math.min(HEIGHT - GROUND_HEIGHT - 90, gapY + gapHeight * 0.5 - 23));
        obstacles.push({
          type: "storm",
          x: WIDTH + 220,
          y: stormY,
          baseY: stormY,
          ampY: 28,
          freq: 2.2,
          phase: Math.random() * Math.PI * 2,
          width: 78,
          height: 46,
        });
      }
    } else if (roll < 0.85) {
      const baseY = 75 + Math.random() * (HEIGHT - GROUND_HEIGHT - 190);
      obstacles.push({
        type: "storm",
        x: WIDTH + 60,
        y: baseY,
        baseY,
        ampY: 22 + Math.random() * 18,
        freq: 1.6 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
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

  function spawnSafeZone() {
    const height = 130;
    const y = 60 + Math.random() * (HEIGHT - GROUND_HEIGHT - height - 40);
    safeZones.push({
      x: WIDTH + 60,
      y,
      width: 110,
      height,
      rewarded: false,
    });
  }

  function spawnWindZone() {
    const types = [
      { label: "↑ UPDRAFT", forceX: 0, forceY: -420 },
      { label: "↓ DOWNDRAFT", forceX: 0, forceY: 420 },
      { label: "← HEADWIND", forceX: -340, forceY: 0 },
      { label: "→ TAILWIND", forceX: 340, forceY: 0 },
    ];
    const chosen = types[Math.floor(Math.random() * types.length)];
    const height = 150;
    const y = 50 + Math.random() * (HEIGHT - GROUND_HEIGHT - height - 30);
    windZones.push({
      x: WIDTH + 60,
      y,
      width: 130,
      height,
      label: chosen.label,
      forceX: chosen.forceX,
      forceY: chosen.forceY,
    });
  }

  function getRouteYAt(screenX) {
    const worldX = (screenX + routeOffset) % ROUTE_SPAN;
    for (let i = 0; i < routeCheckpoints.length - 1; i++) {
      const p0 = routeCheckpoints[i];
      const p1 = routeCheckpoints[i + 1];
      if (worldX >= p0.x && worldX <= p1.x) {
        const t = (worldX - p0.x) / (p1.x - p0.x);
        // Smooth cosine interpolation matching the curved path
        const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;
        return p0.y + (p1.y - p0.y) * smoothT;
      }
    }
    return routeCheckpoints[0].y;
  }

  function updateFlock(dt, flapSpeed) {
    const minX = bird.radius + 4;
    const maxX = WIDTH - bird.radius - 4;
    const minY = bird.radius + 4;
    const maxY = HEIGHT - GROUND_HEIGHT - bird.radius - 2;

    for (let i = 0; i < flock.length; i++) {
      const member = flock[i];
      if (!member.alive) continue;

      const targetX = Math.max(minX, Math.min(maxX, bird.x + member.dx));
      const routeY = getRouteYAt(targetX);
      const formationY = bird.y + member.dy;
      let targetY = formationY * 0.65 + (routeY + member.dy * 0.5) * 0.35;

      // Subtle obstacle-avoidance steering so followers weave naturally around hazards
      for (const obs of obstacles) {
        const dxObs = obs.x + obs.width * 0.5 - member.x;
        if (dxObs > -20 && dxObs < 130) {
          const obsCenterY = obs.y + obs.height * 0.5;
          const dyObs = member.y - obsCenterY;
          if (Math.abs(dyObs) < obs.height * 0.5 + 36) {
            const pushDir = dyObs >= 0 ? 1 : -1;
            targetY += pushDir * 42 * (1 - Math.abs(dxObs) / 130);
          }
        }
      }

      // Natural spacing (gentle separation from nearby flockmates)
      for (let j = 0; j < flock.length; j++) {
        if (i === j || !flock[j].alive) continue;
        const other = flock[j];
        const sx = member.x - other.x;
        const sy = member.y - other.y;
        const dist = Math.hypot(sx, sy);
        if (dist > 0 && dist < 28) {
          targetY += (sy / dist) * (28 - dist) * 0.6;
        }
      }

      targetY = Math.max(minY, Math.min(maxY, targetY));

      // Smooth turning via velocity damping
      const desiredVx = (targetX - member.x) * 5.5;
      const desiredVy = (targetY - member.y) * 5.5;
      member.vx = (member.vx || 0) + (desiredVx - (member.vx || 0)) * Math.min(1, 7.5 * dt);
      member.vy += (desiredVy - member.vy) * Math.min(1, 7.5 * dt);

      member.x = Math.max(minX, Math.min(maxX, member.x + member.vx * dt));
      member.y = Math.max(minY, Math.min(maxY, member.y + member.vy * dt));
      member.wingPhase = bird.wingPhase + member.phaseOffset;
    }
  }

  function updateHUD() {
    levelEl.textContent = currentLevel;
    scoreEl.textContent = score;
    const mins = String(Math.floor(elapsedTime / 60)).padStart(2, "0");
    const secs = String(Math.floor(elapsedTime % 60)).padStart(2, "0");
    timerEl.textContent = `${mins}:${secs}`;
    const reachedCps = routeCheckpoints.filter((cp) => cp.reached).length;
    checkpointsEl.textContent = `${reachedCps}/${routeCheckpoints.length}`;
    distanceEl.textContent = Math.floor(distance);
    const survivingCount = 1 + flock.filter((m) => m.alive).length;
    flockCountEl.textContent = survivingCount;
    staminaFillEl.style.width = `${Math.max(0, (bird.stamina / bird.maxStamina) * 100)}%`;
  }

  function update(dt) {
    farMountainOffset = (farMountainOffset + scrollSpeed * 0.12 * dt) % WIDTH;
    midMountainOffset = (midMountainOffset + scrollSpeed * 0.24 * dt) % WIDTH;
    hillOffset = (hillOffset + scrollSpeed * 0.42 * dt) % WIDTH;
    treeOffset = (treeOffset + scrollSpeed * 0.65 * dt) % 120;
    routeOffset = (routeOffset + scrollSpeed * 0.5 * dt) % ROUTE_SPAN;

    for (const cloud of clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -140) {
        cloud.x = WIDTH + 140;
        cloud.y = 40 + Math.random() * 175;
      }
    }

    if (currentLevel === 3) {
      for (const drop of raindrops) {
        drop.x -= 95 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > HEIGHT) {
          drop.y = -drop.len;
          drop.x = Math.random() * (WIDTH + 120);
        }
        if (drop.x < -20) {
          drop.x = WIDTH + 10;
        }
      }
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningAlpha = 0.45;
        lightningTimer = 3.5 + Math.random() * 4.5;
      }
      if (lightningAlpha > 0) {
        lightningAlpha = Math.max(0, lightningAlpha - 1.4 * dt);
      }
    }

    if (gameState === STATE.ARRIVING) {
      arrivalTimer += dt;
      const landingX = sanctuaryX + 140;
      const landingY = HEIGHT - GROUND_HEIGHT - bird.radius - 4;
      bird.x += (landingX - bird.x) * Math.min(1, 2.5 * dt);
      bird.y += (landingY - bird.y) * Math.min(1, 2.5 * dt);
      bird.vx = 0;
      bird.vy = (landingY - bird.y) * 2;
      bird.wingPhase += dt * 7;

      for (let i = 0; i < flock.length; i++) {
        const member = flock[i];
        if (!member.alive) continue;
        const targetX = landingX - 36 - i * 24;
        const targetY = HEIGHT - GROUND_HEIGHT - bird.radius * member.scale - 4;
        member.x += (targetX - member.x) * Math.min(1, 2.5 * dt);
        member.y += (targetY - member.y) * Math.min(1, 2.5 * dt);
        member.vy = (targetY - member.y) * 2;
        member.wingPhase = bird.wingPhase + member.phaseOffset;
      }

      if (arrivalTimer >= 2.4) {
        const survivingCount = 1 + flock.filter((m) => m.alive).length;
        const survivalBonus = survivingCount * 50;
        gameState = STATE.GAMEOVER;
        if (distance > bestDistance) {
          bestDistance = distance;
          localStorage.setItem("bird_migration_best", String(Math.floor(bestDistance)));
          bestDistanceEl.textContent = Math.floor(bestDistance);
        }
        overlayTitleEl.textContent = "Migration Complete!";
        overlaySubtitleEl.textContent = `All 5 levels cleared! ${survivingCount} birds landed safely at the Grand Sanctuary. Final Score: ${score} pts (+${survivalBonus} survival bonus).`;
        startBtn.textContent = "Play Again";
        overlayEl.classList.remove("hidden");
      }
      return;
    }

    if (gameState !== STATE.PLAYING) return;

    elapsedTime += dt;

    // Progress distance and difficulty (bonus when guiding flock along the migration route)
    const levelCfg = LEVELS[currentLevel];
    const onRoute = Math.abs(bird.y - getRouteYAt(bird.x)) < 38;
    const routeMultiplier = onRoute ? 1.5 : 1;
    distance += ((scrollSpeed * dt) / 25) * routeMultiplier;
    scrollSpeed = Math.min(410, levelCfg.baseSpeed + distance * 0.25);

    if (distance >= levelCfg.targetDistance) {
      completeLevel();
      return;
    }

    // Smooth keyboard & touch steering
    let targetVx = 0;
    if (keys.left) targetVx -= bird.moveSpeed;
    if (keys.right) targetVx += bird.moveSpeed;

    if (pointer.active) {
      const dx = pointer.targetX - bird.x;
      const dy = pointer.targetY - bird.y;
      targetVx = Math.max(-bird.moveSpeed, Math.min(bird.moveSpeed, dx * 6));
      const targetVy = Math.max(-bird.moveSpeed, Math.min(bird.moveSpeed, dy * 6));
      bird.vy += (targetVy - bird.vy) * Math.min(1, 10 * dt);
    } else {
      if (keys.up) {
        bird.vy += (-bird.moveSpeed - bird.vy) * Math.min(1, 9 * dt);
      } else if (keys.down) {
        bird.vy += (bird.moveSpeed - bird.vy) * Math.min(1, 9 * dt);
      } else {
        bird.vy += bird.gravity * dt;
      }
    }

    bird.vx += (targetVx - bird.vx) * Math.min(1, 10 * dt);

    // Apply wind zone forces (player can counter-steer with keyboard or touch)
    for (const wz of windZones) {
      if (circleRectCollide(bird.x, bird.y, bird.radius, wz.x, wz.y, wz.width, wz.height)) {
        bird.vx += wz.forceX * dt;
        bird.vy += wz.forceY * dt;
      }
    }

    bird.x += bird.vx * dt;
    bird.y += bird.vy * dt;

    const flapSpeed = bird.vy < 0 || pointer.active || keys.up ? 18 : 9;
    bird.wingPhase += dt * flapSpeed;

    // Passive stamina drain (reduced when flying on the migration route)
    const drainRate = onRoute ? 1.8 : 3.2;
    bird.stamina = Math.max(0, bird.stamina - drainRate * dt);

    // Keep the bird inside the game screen
    const minX = bird.radius + 6;
    const maxX = WIDTH - bird.radius - 6;
    const minY = bird.radius + 6;
    const maxY = HEIGHT - GROUND_HEIGHT - bird.radius - 2;

    if (bird.x < minX) {
      bird.x = minX;
      bird.vx = 0;
    } else if (bird.x > maxX) {
      bird.x = maxX;
      bird.vx = 0;
    }

    if (bird.y < minY) {
      bird.y = minY;
      bird.vy = 0;
    } else if (bird.y > maxY) {
      bird.y = maxY;
      bird.vy = 0;
    }

    updateFlock(dt, flapSpeed);

    // Check migration route checkpoints
    for (let tile = 0; tile < 2; tile++) {
      for (const cp of routeCheckpoints) {
        const screenX = tile * ROUTE_SPAN + cp.x - routeOffset;
        if (!cp.reached && Math.hypot(bird.x - screenX, bird.y - cp.y) < 36) {
          cp.reached = true;
          score += 25;
          floatingTexts.push({
            x: bird.x,
            y: bird.y - 24,
            text: "+25 pts",
            life: 1.0,
          });
        }
      }
    }

    if (bird.stamina <= 0) {
      endGame("You ran out of stamina!");
      return;
    }

    // Spawn obstacles and berries
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = Math.max(levelCfg.minSpawn, 1.8 - distance * 0.0018);
    }

    collectibleTimer -= dt;
    if (collectibleTimer <= 0) {
      spawnCollectible();
      collectibleTimer = 1.6 + Math.random() * 1.4;
    }

    safeZoneTimer -= dt;
    if (safeZoneTimer <= 0) {
      spawnSafeZone();
      safeZoneTimer = 6.5 + Math.random() * 3.5;
    }

    windZoneTimer -= dt;
    if (windZoneTimer <= 0) {
      spawnWindZone();
      windZoneTimer = currentLevel === 5 ? 3.2 + Math.random() * 2.0 : 5.0 + Math.random() * 3.0;
    }

    // Update passage checkpoints between mountain barriers
    for (let i = passageCheckpoints.length - 1; i >= 0; i--) {
      const pc = passageCheckpoints[i];
      pc.x -= scrollSpeed * dt;

      if (!pc.cleared && Math.hypot(bird.x - pc.x, bird.y - pc.y) < 34) {
        pc.cleared = true;
        const survivingCount = 1 + flock.filter((m) => m.alive).length;
        const bonus = survivingCount * 15;
        score += bonus;
        bird.stamina = Math.min(bird.maxStamina, bird.stamina + 10);
        floatingTexts.push({
          x: pc.x,
          y: pc.y - 24,
          text: `Passage! +${bonus} pts (${survivingCount} birds)`,
          life: 1.2,
        });
      }

      if (pc.x + pc.radius < -20) {
        passageCheckpoints.splice(i, 1);
      }
    }

    // Update wind zones
    for (let i = windZones.length - 1; i >= 0; i--) {
      const wz = windZones[i];
      wz.x -= scrollSpeed * dt;
      if (wz.x + wz.width < -20) {
        windZones.splice(i, 1);
      }
    }

    // Update safe migration zones
    for (let i = safeZones.length - 1; i >= 0; i--) {
      const zone = safeZones[i];
      zone.x -= scrollSpeed * dt;

      if (!zone.rewarded && circleRectCollide(bird.x, bird.y, bird.radius, zone.x, zone.y, zone.width, zone.height)) {
        zone.rewarded = true;
        bird.stamina = Math.min(bird.maxStamina, bird.stamina + 25);
        distance += 50;
        floatingTexts.push({
          x: bird.x,
          y: bird.y - 28,
          text: "Safe Zone! +50 km & +25 Stamina",
          life: 1.4,
        });
      }

      if (zone.x + zone.width < -20) {
        safeZones.splice(i, 1);
      }
    }

    // Update floating reward texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
      }
    }

    // Update obstacles & check collisions for leader and flock
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.x -= scrollSpeed * dt;
      if (obs.type === "storm") {
        obs.phase += obs.freq * dt;
        obs.y = obs.baseY + Math.sin(obs.phase) * obs.ampY;
      }

      if (obs.x + obs.width < -20) {
        obstacles.splice(i, 1);
        continue;
      }

      if (birdHitsObstacle(bird.x, bird.y, bird.radius - 2, obs)) {
        endGame(obs.type === "storm" ? "Caught in a storm cloud!" : "Crashed into a mountain peak!");
        return;
      }

      for (const member of flock) {
        if (!member.alive) continue;
        const memberRadius = (bird.radius - 2) * member.scale;
        if (birdHitsObstacle(member.x, member.y, memberRadius, obs)) {
          member.alive = false;
          floatingTexts.push({
            x: member.x,
            y: member.y - 16,
            text: "Bird lost!",
            life: 1.0,
          });
        }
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

  function birdHitsObstacle(cx, cy, cr, obs) {
    if (obs.type === "storm") {
      return circleRectCollide(cx, cy, cr, obs.x, obs.y, obs.width, obs.height);
    }
    if (obs.type === "upper_peak") {
      return circleTriangleCollide(
        cx, cy, cr,
        obs.x, obs.y,
        obs.x + obs.width * 0.5, obs.y + obs.height,
        obs.x + obs.width, obs.y
      );
    }
    // Mountain peak is a triangle: (x, y+h), (x+w/2, y), (x+w, y+h)
    return circleTriangleCollide(
      cx, cy, cr,
      obs.x, obs.y + obs.height,
      obs.x + obs.width * 0.5, obs.y,
      obs.x + obs.width, obs.y + obs.height
    );
  }

  function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (px - x1) ** 2 + (py - y1) ** 2;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return (px - projX) ** 2 + (py - projY) ** 2;
  }

  function circleTriangleCollide(cx, cy, cr, x1, y1, x2, y2, x3, y3) {
    const rSq = cr * cr;
    if (
      pointToSegmentDistSq(cx, cy, x1, y1, x2, y2) <= rSq ||
      pointToSegmentDistSq(cx, cy, x2, y2, x3, y3) <= rSq ||
      pointToSegmentDistSq(cx, cy, x3, y3, x1, y1) <= rSq
    ) {
      return true;
    }
    // Check if circle center is inside triangle
    const d1 = (cx - x2) * (y1 - y2) - (x1 - x2) * (cy - y2);
    const d2 = (cx - x3) * (y2 - y3) - (x2 - x3) * (cy - y3);
    const d3 = (cx - x1) * (y3 - y1) - (x3 - x1) * (cy - y1);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
  }

  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function drawSky() {
    const isAlpine = currentLevel === 2;
    const isStormy = currentLevel === 3;
    const isSunrise = currentLevel === 5;
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    if (isStormy) {
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(0.45, "#1e293b");
      grad.addColorStop(0.82, "#334155");
      grad.addColorStop(1, "#475569");
    } else if (isSunrise) {
      grad.addColorStop(0, "#312e81");
      grad.addColorStop(0.35, "#be185d");
      grad.addColorStop(0.68, "#f97316");
      grad.addColorStop(1, "#fde047");
    } else if (isAlpine) {
      grad.addColorStop(0, "#1e3a8a");
      grad.addColorStop(0.4, "#2563eb");
      grad.addColorStop(0.75, "#93c5fd");
      grad.addColorStop(1, "#fed7aa");
    } else {
      grad.addColorStop(0, "#0369a1");
      grad.addColorStop(0.45, "#38bdf8");
      grad.addColorStop(0.8, "#bae6fd");
      grad.addColorStop(1, "#fef3c7");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    if (isStormy) {
      if (lightningAlpha > 0) {
        ctx.fillStyle = `rgba(226, 232, 240, ${lightningAlpha})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
      return;
    }

    // Sun with atmospheric glow
    const sunX = WIDTH - 120;
    const sunY = isSunrise ? HEIGHT - GROUND_HEIGHT - 95 : 92;
    const glowRadius = isSunrise ? 150 : 95;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, glowRadius);
    glow.addColorStop(0, "rgba(254, 240, 138, 0.95)");
    glow.addColorStop(0.35, isSunrise ? "rgba(251, 146, 60, 0.45)" : "rgba(253, 224, 71, 0.35)");
    glow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMountainRange(offset, baseY, peaks, fillColor, highlightColor) {
    for (let tile = 0; tile < 2; tile++) {
      const startX = tile * WIDTH - offset;
      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(startX, HEIGHT - GROUND_HEIGHT);
      for (const [px, py] of peaks) {
        ctx.lineTo(startX + px * WIDTH, baseY - py);
      }
      ctx.lineTo(startX + WIDTH, HEIGHT - GROUND_HEIGHT);
      ctx.closePath();
      ctx.fill();

      if (highlightColor) {
        ctx.fillStyle = highlightColor;
        for (let i = 1; i < peaks.length - 1; i += 2) {
          const [px, py] = peaks[i];
          const peakX = startX + px * WIDTH;
          const peakY = baseY - py;
          ctx.beginPath();
          ctx.moveTo(peakX, peakY);
          ctx.lineTo(peakX - 18, peakY + 26);
          ctx.lineTo(peakX + 4, peakY + 20);
          ctx.lineTo(peakX + 18, peakY + 28);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function drawDistantLandscapes() {
    const isAlpine = currentLevel === 2;
    const isStormy = currentLevel === 3;
    const isSunrise = currentLevel === 5;
    const farPeaks = isAlpine
      ? [
          [0, 60], [0.12, 185], [0.24, 95], [0.38, 225],
          [0.52, 110], [0.68, 210], [0.84, 100], [1, 60],
        ]
      : [
          [0, 55], [0.14, 125], [0.28, 80], [0.45, 155],
          [0.62, 95], [0.78, 140], [0.92, 75], [1, 55],
        ];
    drawMountainRange(
      farMountainOffset,
      HEIGHT - GROUND_HEIGHT,
      farPeaks,
      isStormy ? "#334155" : isSunrise ? "#7c2d12" : isAlpine ? "#64748b" : "#7da2c8",
      isAlpine ? "rgba(248, 250, 252, 0.6)" : isSunrise ? "rgba(253, 186, 116, 0.45)" : null
    );

    const midPeaks = isAlpine
      ? [
          [0, 40], [0.14, 165], [0.28, 60], [0.44, 190],
          [0.6, 55], [0.76, 175], [0.9, 65], [1, 40],
        ]
      : [
          [0, 35], [0.12, 95], [0.26, 55], [0.4, 118],
          [0.56, 65], [0.72, 105], [0.88, 50], [1, 35],
        ];
    drawMountainRange(
      midMountainOffset,
      HEIGHT - GROUND_HEIGHT,
      midPeaks,
      isStormy ? "#1e293b" : isSunrise ? "#431407" : isAlpine ? "#334155" : "#52799e",
      isStormy
        ? "rgba(148, 163, 184, 0.25)"
        : isSunrise
          ? "rgba(254, 240, 138, 0.5)"
          : isAlpine
            ? "rgba(255, 255, 255, 0.9)"
            : "rgba(241, 245, 249, 0.55)"
    );

    // Rolling distant hills / alpine valleys
    for (let tile = 0; tile < 2; tile++) {
      const startX = tile * WIDTH - hillOffset;
      ctx.fillStyle = isStormy ? "#14532d" : isSunrise ? "#166534" : isAlpine ? "#0f766e" : "#2f855a";
      ctx.beginPath();
      ctx.moveTo(startX, HEIGHT - GROUND_HEIGHT);
      ctx.quadraticCurveTo(startX + WIDTH * 0.25, HEIGHT - GROUND_HEIGHT - 55, startX + WIDTH * 0.5, HEIGHT - GROUND_HEIGHT - 18);
      ctx.quadraticCurveTo(startX + WIDTH * 0.75, HEIGHT - GROUND_HEIGHT - 60, startX + WIDTH, HEIGHT - GROUND_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTrees() {
    const baseY = HEIGHT - GROUND_HEIGHT;
    for (let x = -treeOffset; x < WIDTH + 120; x += 120) {
      // Pine tree
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x + 16, baseY - 18, 6, 18);

      ctx.fillStyle = "#166534";
      ctx.beginPath();
      ctx.moveTo(x + 19, baseY - 56);
      ctx.lineTo(x + 2, baseY - 18);
      ctx.lineTo(x + 36, baseY - 18);
      ctx.closePath();
      ctx.fill();

      // Deciduous tree
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x + 74, baseY - 16, 6, 16);

      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.arc(x + 77, baseY - 28, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawClouds() {
    const isStormy = currentLevel === 3;
    const isSunrise = currentLevel === 5;
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = isStormy
        ? `rgba(51, 65, 85, ${Math.min(0.92, c.opacity + 0.2)})`
        : isSunrise
          ? `rgba(254, 215, 170, ${c.opacity})`
          : `rgba(255, 255, 255, ${c.opacity})`;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(22, -8, 28, 0, Math.PI * 2);
      ctx.arc(50, -2, 22, 0, Math.PI * 2);
      ctx.arc(24, 6, 20, 0, Math.PI * 2);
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

    // Shimmering river in Level 5
    if (currentLevel === 5) {
      const riverGrad = ctx.createLinearGradient(0, y + 14, 0, HEIGHT);
      riverGrad.addColorStop(0, "#38bdf8");
      riverGrad.addColorStop(0.5, "#0284c7");
      riverGrad.addColorStop(1, "#0369a1");
      ctx.fillStyle = riverGrad;
      ctx.fillRect(0, y + 16, WIDTH, GROUND_HEIGHT - 22);

      ctx.fillStyle = "rgba(254, 240, 138, 0.5)";
      ctx.fillRect(0, y + 22, WIDTH, 3);
    }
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
      } else if (obs.type === "upper_peak") {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y);
        ctx.lineTo(obs.x + obs.width * 0.5, obs.y + obs.height);
        ctx.lineTo(obs.x + obs.width, obs.y);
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

  function drawBirdShape(x, y, vy, wingPhase, scale, bodyColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const tilt = Math.max(-0.45, Math.min(0.5, vy / 500));
    ctx.rotate(tilt);

    const r = bird.radius;
    const wingAngle = Math.sin(wingPhase) * 0.65;

    // Tail feathers
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(-r - 2, -2);
    ctx.lineTo(-r - 16, -9);
    ctx.lineTo(-r - 12, 0);
    ctx.lineTo(-r - 16, 8);
    ctx.lineTo(-r - 2, 4);
    ctx.closePath();
    ctx.fill();

    // Main body
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 5, r - 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm belly patch
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.ellipse(2, 4, r - 1, r - 7, 0, 0, Math.PI);
    ctx.fill();

    // Animated wing
    ctx.save();
    ctx.translate(-3, 0);
    ctx.rotate(wingAngle);
    ctx.fillStyle = "#fde68a";
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, -2, 12, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Beak
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.moveTo(r + 3, -4);
    ctx.lineTo(r + 16, 0);
    ctx.lineTo(r + 3, 5);
    ctx.closePath();
    ctx.fill();

    // Cartoon eye (sclera, pupil, highlight)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(8, -5, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(9.5, -5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(10.3, -6, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlock() {
    for (const member of flock) {
      if (!member.alive) continue;
      drawBirdShape(member.x, member.y, member.vy, member.wingPhase, member.scale, "#fbbf24");
    }
  }

  function drawBird() {
    const onRoute = gameState === STATE.PLAYING && Math.abs(bird.y - getRouteYAt(bird.x)) < 38;
    if (onRoute) {
      ctx.save();
      ctx.strokeStyle = "rgba(254, 240, 138, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bird.x, bird.y, bird.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawBirdShape(bird.x, bird.y, bird.vy, bird.wingPhase, 1, "#f59e0b");
  }

  function drawMigrationRoute() {
    ctx.save();
    // Curved dashed route path
    ctx.strokeStyle = "rgba(254, 240, 138, 0.55)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 12) {
      const y = getRouteYAt(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Checkpoints along the route
    for (let tile = 0; tile < 2; tile++) {
      for (const cp of routeCheckpoints) {
        const screenX = tile * ROUTE_SPAN + cp.x - routeOffset;
        if (screenX < -40 || screenX > WIDTH + 40) continue;

        ctx.fillStyle = cp.reached
          ? "rgba(34, 197, 94, 0.85)"
          : "rgba(253, 224, 71, 0.8)";
        ctx.beginPath();
        ctx.arc(screenX, cp.y, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(screenX, cp.y, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cp.label, screenX, cp.y - 18);
      }
    }
    ctx.restore();
  }

  function drawPassageCheckpoints() {
    for (const pc of passageCheckpoints) {
      ctx.save();
      ctx.strokeStyle = pc.cleared
        ? "rgba(74, 222, 128, 0.9)"
        : "rgba(250, 204, 21, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, pc.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = pc.cleared
        ? "rgba(74, 222, 128, 0.25)"
        : "rgba(250, 204, 21, 0.18)";
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, pc.radius - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWindZones() {
    for (const wz of windZones) {
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.strokeStyle = "rgba(125, 211, 252, 0.7)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.roundRect(wz.x, wz.y, wz.width, wz.height, 14);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(224, 242, 254, 0.95)";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(wz.label, wz.x + wz.width / 2, wz.y + 20);
      ctx.restore();
    }
  }

  function drawSafeZones() {
    for (const zone of safeZones) {
      ctx.save();
      ctx.fillStyle = zone.rewarded
        ? "rgba(34, 197, 94, 0.25)"
        : "rgba(16, 185, 129, 0.18)";
      ctx.strokeStyle = zone.rewarded
        ? "rgba(74, 222, 128, 0.9)"
        : "rgba(52, 211, 153, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(zone.x, zone.y, zone.width, zone.height, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(236, 253, 245, 0.9)";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SAFE ZONE", zone.x + zone.width / 2, zone.y + 20);
      ctx.restore();
    }
  }

  function drawFloatingTexts() {
    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.fillStyle = "#fef08a";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
      ctx.lineWidth = 3;
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawStormRain() {
    if (currentLevel !== 3) return;
    ctx.save();
    ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of raindrops) {
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 4, drop.y + drop.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSanctuary() {
    if (gameState !== STATE.ARRIVING) return;
    const baseY = HEIGHT - GROUND_HEIGHT;
    ctx.save();
    // Large safe landing meadow
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.roundRect(sanctuaryX, baseY - 22, 260, 32, 16);
    ctx.fill();

    ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GRAND SANCTUARY", sanctuaryX + 130, baseY - 32);
    ctx.restore();
  }

  function render() {
    drawSky();
    drawClouds();
    drawDistantLandscapes();
    drawTrees();
    drawStormRain();
    drawMigrationRoute();
    drawPassageCheckpoints();
    drawWindZones();
    drawSafeZones();
    drawObstacles();
    drawCollectibles();
    drawGround();
    drawSanctuary();
    drawFlock();
    drawBird();
    drawFloatingTexts();
  }

  function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  function updatePointerTarget(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.targetX = ((clientX - rect.left) / rect.width) * WIDTH;
    pointer.targetY = ((clientY - rect.top) / rect.height) * HEIGHT;
  }

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      keys.up = true;
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      keys.down = true;
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
      e.preventDefault();
      keys.left = true;
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      e.preventDefault();
      keys.right = true;
    } else if (e.code === "KeyP" || e.code === "Escape") {
      e.preventDefault();
      togglePause();
    } else if (e.code === "Space") {
      e.preventDefault();
      if (gameState === STATE.START || gameState === STATE.GAMEOVER || gameState === STATE.LEVEL_COMPLETE || gameState === STATE.PAUSED) {
        startGame();
      } else {
        flap();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = false;
    else if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = false;
    else if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    else if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
  });

  // Pointer & mobile touch controls
  canvas.addEventListener("pointerdown", (e) => {
    if (gameState === STATE.ARRIVING) {
      arrivalTimer += dt;
      const landingX = sanctuaryX + 140;
      const landingY = HEIGHT - GROUND_HEIGHT - bird.radius - 4;
      bird.x += (landingX - bird.x) * Math.min(1, 2.5 * dt);
      bird.y += (landingY - bird.y) * Math.min(1, 2.5 * dt);
      bird.vx = 0;
      bird.vy = (landingY - bird.y) * 2;
      bird.wingPhase += dt * 7;

      for (let i = 0; i < flock.length; i++) {
        const member = flock[i];
        if (!member.alive) continue;
        const targetX = landingX - 36 - i * 24;
        const targetY = HEIGHT - GROUND_HEIGHT - bird.radius * member.scale - 4;
        member.x += (targetX - member.x) * Math.min(1, 2.5 * dt);
        member.y += (targetY - member.y) * Math.min(1, 2.5 * dt);
        member.vy = (targetY - member.y) * 2;
        member.wingPhase = bird.wingPhase + member.phaseOffset;
      }

      if (arrivalTimer >= 2.4) {
        const survivingCount = 1 + flock.filter((m) => m.alive).length;
        const survivalBonus = survivingCount * 50;
        gameState = STATE.GAMEOVER;
        if (distance > bestDistance) {
          bestDistance = distance;
          localStorage.setItem("bird_migration_best", String(Math.floor(bestDistance)));
          bestDistanceEl.textContent = Math.floor(bestDistance);
        }
        overlayTitleEl.textContent = "Migration Complete!";
        overlaySubtitleEl.textContent = `All 5 levels cleared! ${survivingCount} birds landed safely at the Grand Sanctuary. Final Score: ${score} pts (+${survivalBonus} survival bonus).`;
        startBtn.textContent = "Play Again";
        overlayEl.classList.remove("hidden");
      }
      return;
    }

    if (gameState !== STATE.PLAYING) return;

    elapsedTime += dt;
    pointer.active = true;
    updatePointerTarget(e.clientX, e.clientY);
    flap();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointer.active || gameState !== STATE.PLAYING) return;
    updatePointerTarget(e.clientX, e.clientY);
  });

  window.addEventListener("pointerup", () => {
    pointer.active = false;
  });

  window.addEventListener("pointercancel", () => {
    pointer.active = false;
  });

  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);

  requestAnimationFrame(gameLoop);
})();
