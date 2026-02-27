(() => {
  "use strict";

  const WIDTH = 900;
  const HEIGHT = 600;
  const RECORDS_KEY = "el_patito_ladron_records";

  const COLOR_TEXT = "rgb(255,80,80)";
  const COLOR_TIMER = "rgb(230,230,230)";
  const COLOR_GOLD = "rgb(255,215,0)";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const background = new Image();
  background.src = "./cerrosilla.jpg";

  const duckImg = new Image();
  duckImg.src = "./patito.png";

  const cursorImg = new Image();
  cursorImg.src = "./chiriwillo.png";

  const loseAudio = new Audio("./YA NO VENGAN.mp3");
  loseAudio.volume = 0.8;

  let mouseX = WIDTH / 2;
  let mouseY = HEIGHT / 2;
  let records = loadRecords();
  let gameStart = performance.now();
  let roundLost = false;
  let restartAt = 0;

  let recordState = null;
  // { position, initials, tempRecords, score }

  const duck = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    startMs: performance.now(),
    reset() {
      this.x = randInt(100, WIDTH - 100);
      this.y = randInt(100, HEIGHT - 100);
      this.startMs = performance.now();
    },
    update(mx, my, now) {
      const seconds = (now - this.startMs) / 1000;
      const speed = 1 + seconds * 0.35;
      const dx = mx - this.x;
      const dy = my - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        this.x += (dx / dist) * speed;
        this.y += (dy / dist) * speed;
      }
    },
    collides(mx, my) {
      return Math.hypot(mx - this.x, my - this.y) < 35;
    },
    draw() {
      if (duckImg.complete) {
        ctx.drawImage(duckImg, this.x - 35, this.y - 35, 70, 70);
      } else {
        ctx.fillStyle = COLOR_TEXT;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  duck.reset();

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    mouseX = (e.clientX - rect.left) * scaleX;
    mouseY = (e.clientY - rect.top) * scaleY;
  });

  document.addEventListener("keydown", (e) => {
    if (!recordState) {
      return;
    }

    if (e.key === "Enter" && recordState.initials.length === 3) {
      records.push({ name: recordState.initials, time: recordState.score });
      records.sort((a, b) => b.time - a.time);
      records = records.slice(0, 3);
      saveRecords(records);

      recordState = null;
      restartAt = performance.now() + 2000;
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      recordState.initials = recordState.initials.slice(0, -1);
      return;
    }

    if (/^[a-zA-Z]$/.test(e.key) && recordState.initials.length < 3) {
      recordState.initials += e.key.toUpperCase();
    }
  });

  function gameLoop(now) {
    drawBackground();

    if (recordState) {
      drawRecordInput(recordState);
      drawCursor();
      requestAnimationFrame(gameLoop);
      return;
    }

    if (!roundLost) {
      const elapsed = (now - gameStart) / 1000;
      drawTimer(elapsed);
      drawTopRecord();
      duck.update(mouseX, mouseY, now);
      duck.draw();

      if (duck.collides(mouseX, mouseY)) {
        roundLost = true;
        const score = elapsed;
        playLoseAudio();
        const pos = evaluateRecord(score, records);

        if (pos !== null) {
          const temp = [...records, { name: "___", time: score }]
            .sort((a, b) => b.time - a.time)
            .slice(0, 3);

          recordState = {
            position: pos,
            initials: "",
            tempRecords: temp,
            score
          };
        } else {
          restartAt = now + 2000;
        }
      }
    } else if (now >= restartAt) {
      resetRound(now);
    }

    drawCursor();
    requestAnimationFrame(gameLoop);
  }

  function resetRound(now) {
    duck.reset();
    gameStart = now;
    roundLost = false;
    restartAt = 0;
  }

  function drawBackground() {
    if (background.complete) {
      ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
    } else {
      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  function drawTimer(seconds) {
    ctx.fillStyle = COLOR_TIMER;
    ctx.font = "bold 24px Consolas, monospace";
    ctx.fillText(formatTime(seconds), 10, 30);
  }

  function drawTopRecord() {
    if (!records.length) {
      return;
    }
    const top = records[0];
    const text = `TOP: ${top.name} ${formatTime(top.time)}`;
    ctx.font = "bold 24px Consolas, monospace";
    const width = ctx.measureText(text).width;
    ctx.fillStyle = COLOR_GOLD;
    ctx.fillText(text, WIDTH - width - 10, 30);
  }

  function drawCursor() {
    if (cursorImg.complete) {
      ctx.drawImage(cursorImg, mouseX - 20, mouseY - 20, 40, 40);
    } else {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(mouseX, mouseY, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRecordInput(state) {
    ctx.fillStyle = COLOR_TEXT;
    ctx.font = "bold 48px Consolas, monospace";
    drawCenteredText("NUEVO RECORD", 80);

    ctx.font = "bold 28px Consolas, monospace";
    let y = 150;
    for (let i = 0; i < state.tempRecords.length; i += 1) {
      const r = state.tempRecords[i];
      const arrow = i === state.position ? "> " : "  ";
      const line = `${arrow}${r.name}  ${formatTime(r.time)}`;
      ctx.fillStyle = i === state.position ? COLOR_GOLD : COLOR_TIMER;
      ctx.fillText(line, WIDTH / 2 - 120, y + i * 40);
    }

    ctx.fillStyle = COLOR_TIMER;
    ctx.font = "bold 24px Consolas, monospace";
    drawCenteredText("Ingresa 3 iniciales:", 300);

    ctx.fillStyle = "#fff";
    ctx.font = "bold 48px Consolas, monospace";
    drawCenteredText(state.initials, 355);
  }

  function drawCenteredText(text, y) {
    const w = ctx.measureText(text).width;
    ctx.fillText(text, WIDTH / 2 - w / 2, y);
  }

  function formatTime(value) {
    return value.toFixed(4);
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed
        .map((item) => ({
          name: String(item.name || "___").slice(0, 3).toUpperCase(),
          time: Number(item.time) || 0
        }))
        .sort((a, b) => b.time - a.time)
        .slice(0, 3);
    } catch (_err) {
      return [];
    }
  }

  function saveRecords(newRecords) {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(newRecords));
  }

  function evaluateRecord(time, currentRecords) {
    const temp = [...currentRecords, { name: "___", time }].sort(
      (a, b) => b.time - a.time
    );
    for (let i = 0; i < Math.min(3, temp.length); i += 1) {
      if (temp[i].time === time) {
        return i;
      }
    }
    return null;
  }

  function playLoseAudio() {
    try {
      loseAudio.currentTime = 0;
      void loseAudio.play();
    } catch (_err) {
      // Browser blocked autoplay until user interaction.
    }
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  requestAnimationFrame((ts) => {
    gameStart = ts;
    duck.startMs = ts;
    requestAnimationFrame(gameLoop);
  });
})();
