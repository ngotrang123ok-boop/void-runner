const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const briefing = document.getElementById("briefing");
const launchButton = document.getElementById("launchButton");
const restartButton = document.getElementById("restartButton");
const resultPanel = document.getElementById("resultPanel");
const resultTitle = document.getElementById("resultTitle");
const resultEyebrow = document.getElementById("resultEyebrow");

let W = 0, H = 0, dpr = 1, running = false, ended = false;
let stars = [], asteroids = [], crystals = [];
let particles = [];
let score = 0, shield = 100, distance = 48.2, elapsed = 0;
const keys = {};
const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, radius: 16 };

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ship.x = ship.x || W * .72;
  ship.y = ship.y || H * .52;
  makeStars();
}

function makeStars() {
  const count = Math.floor((W * H) / 9000);
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.2 + .15,
    a: Math.random() * .7 + .15
  }));
}

function resetGame() {
  running = true;
  ended = false;
  score = 0;
  shield = 100;
  distance = 48.2;
  elapsed = 0;
  asteroids = [];
  crystals = [];
  particles = [];
  ship.x = W * .72;
  ship.y = H * .52;
  ship.vx = ship.vy = ship.angle = 0;
  for (let i = 0; i < 10; i++) spawnAsteroid(true);
  for (let i = 0; i < 12; i++) spawnCrystal();
  updateHud();
  resultPanel.classList.remove("visible");
  briefing.classList.add("hidden");
  canvas.focus();
}

function spawnAsteroid(initial = false) {
  const r = 12 + Math.random() * 28;
  asteroids.push({
    x: initial ? Math.random() * W : W + r,
    y: Math.random() * H,
    r,
    vx: -(28 + Math.random() * 65),
    vy: (Math.random() - .5) * 12,
    spin: (Math.random() - .5) * .8,
    angle: Math.random() * 6.28,
    points: Array.from({ length: 9 }, (_, i) => ({ a: i * 6.28 / 9, v: .72 + Math.random() * .35 }))
  });
}

function spawnCrystal() {
  const isNear = crystals.length < 2;
  crystals.push({
    x: isNear ? W * (.35 + Math.random() * .45) : W + Math.random() * W,
    y: 100 + Math.random() * (H - 200),
    r: 9,
    phase: Math.random() * 6.28
  });
}

function update(dt) {
  elapsed += dt;
  if (!running) return;

  const ax = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  const ay = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  const boost = keys.shift ? 1.8 : 1;
  ship.vx += ax * 380 * boost * dt;
  ship.vy += ay * 380 * boost * dt;
  ship.vx *= Math.pow(.055, dt);
  ship.vy *= Math.pow(.055, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(55, Math.min(W - 55, ship.x));
  ship.y = Math.max(85, Math.min(H - 45, ship.y));
  if (Math.abs(ship.vx) + Math.abs(ship.vy) > 8) ship.angle = Math.atan2(ship.vy, ship.vx);

  distance += dt * (.8 + (keys.shift ? .8 : 0));
  if (Math.floor(elapsed * 18) % 2 === 0) {
    particles.push({ x: ship.x - Math.cos(ship.angle) * 20, y: ship.y - Math.sin(ship.angle) * 20, vx: -50 - Math.random() * 90, vy: (Math.random()-.5)*20, life: .4, r: 1+Math.random()*2 });
  }

  asteroids.forEach(a => {
    a.x += (a.vx - (keys.shift ? 28 : 0)) * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
  });
  asteroids = asteroids.filter(a => a.x > -80);
  if (asteroids.length < 10 && Math.random() < dt * .9) spawnAsteroid();

  crystals.forEach(c => {
    c.x -= (30 + (keys.shift ? 28 : 0)) * dt;
  });
  crystals = crystals.filter(c => c.x > -30);
  while (crystals.length < 5) spawnCrystal();

  for (const a of asteroids) {
    const dx = ship.x - a.x, dy = ship.y - a.y;
    if (dx*dx + dy*dy < (ship.radius + a.r * .8) ** 2) {
      shield -= 18;
      a.x = -100;
      burst(ship.x, ship.y, "#83d6d0", 14);
      if (shield <= 0) endGame(false);
      updateHud();
    }
  }
  for (const c of crystals) {
    const dx = ship.x - c.x, dy = ship.y - c.y;
    if (dx*dx + dy*dy < (ship.radius + c.r + 8) ** 2) {
      const cx = c.x, cy = c.y;
      c.x = -100;
      score++;
      burst(cx, cy, "#ff5a1f", 18);
      updateHud();
      if (score >= 12) endGame(true);
    }
  }

  particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
  particles = particles.filter(p => p.life > 0);
  updateHud();
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 6.28, speed = 30 + Math.random() * 120;
    particles.push({ x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed, life: .5+Math.random()*.5, r: 1+Math.random()*2, color });
  }
}

function endGame(won) {
  running = false;
  ended = true;
  resultEyebrow.textContent = won ? "NHIỆM VỤ HOÀN TẤT" : "TÀU ĐÃ MẤT LIÊN LẠC";
  resultTitle.textContent = won ? "VỀ ĐÍCH" : "THẤT BẠI";
  resultPanel.classList.add("visible");
}

function updateHud() {
  document.getElementById("distanceValue").textContent = String(distance).padStart(6, "0").slice(0, 6);
  document.getElementById("shieldValue").textContent = Math.max(0, shield) + "%";
  document.getElementById("shieldBar").style.width = Math.max(0, shield) + "%";
  document.getElementById("crystalValue").textContent = score + " / 12";
  document.getElementById("crystalBar").style.width = (score / 12 * 100) + "%";
}

function draw() {
  ctx.fillStyle = "#090d0d";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = .8;
  stars.forEach(s => {
    s.x -= running ? .12 : .04;
    if (s.x < 0) s.x = W;
    ctx.fillStyle = `rgba(220,232,224,${s.a})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  });
  ctx.restore();

  const nebula = ctx.createRadialGradient(W*.66,H*.48,0,W*.66,H*.48,W*.46);
  nebula.addColorStop(0, "rgba(60,86,82,.12)");
  nebula.addColorStop(.55, "rgba(31,48,46,.06)");
  nebula.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = nebula;
  ctx.fillRect(0,0,W,H);

  drawPlanet();

  if (!running && !ended) drawGhostShip(W*.72, H*.52);
  else drawShip();

  asteroids.forEach(drawAsteroid);
  crystals.forEach(drawCrystal);

  particles.forEach(p => {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color || "#83d6d0";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.28);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPlanet() {
  const x = W * .82, y = H * .4, r = Math.min(W,H) * .13;
  ctx.save();
  ctx.globalAlpha = .72;
  const g = ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);
  g.addColorStop(0, "#6a8178");
  g.addColorStop(.55, "#293a36");
  g.addColorStop(1, "#101515");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x,y,r,0,6.28);
  ctx.fill();
  ctx.fillStyle = "rgba(180,200,190,.09)";
  ctx.beginPath();
  ctx.ellipse(x-r*.2,y-r*.05,r*.65,r*.12,.2,0,6.28);
  ctx.fill();
  ctx.restore();
}

function drawGhostShip(x,y) {
  ship.x = x; ship.y = y;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(.1);
  drawShipShape(false);
  ctx.restore();
}

function drawShip() {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  drawShipShape(true);
  ctx.restore();
}

function drawShipShape(active) {
  ctx.shadowColor = "#83d6d0";
  ctx.shadowBlur = active ? 16 : 8;
  ctx.fillStyle = "#d7ded7";
  ctx.beginPath();
  ctx.moveTo(25,0);
  ctx.lineTo(7,-12);
  ctx.lineTo(-17,-10);
  ctx.lineTo(-25,-18);
  ctx.lineTo(-21,0);
  ctx.lineTo(-25,18);
  ctx.lineTo(-17,10);
  ctx.lineTo(7,12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#192220";
  ctx.beginPath();
  ctx.moveTo(10,0); ctx.lineTo(-4,-7); ctx.lineTo(-12,0); ctx.lineTo(-4,7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#83d6d0";
  ctx.beginPath(); ctx.arc(1,0,4,0,6.28); ctx.fill();
  ctx.strokeStyle = "rgba(131,214,208,.35)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0,0,30 + Math.sin(performance.now()/300)*2,0,6.28); ctx.stroke();
  ctx.fillStyle = "#ff7042";
  ctx.beginPath(); ctx.moveTo(-24,-5); ctx.lineTo(-38,-2); ctx.lineTo(-24,2); ctx.closePath(); ctx.fill();
}

function drawAsteroid(a) {
  ctx.save();
  ctx.translate(a.x,a.y);
  ctx.rotate(a.angle);
  ctx.fillStyle = "#4a4b43";
  ctx.strokeStyle = "rgba(205,207,192,.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  a.points.forEach((p,i) => {
    const x = Math.cos(p.a)*a.r*p.v, y = Math.sin(p.a)*a.r*p.v;
    i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCrystal(c) {
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.rotate(Math.sin(performance.now()/500+c.phase)*.15);
  ctx.shadowColor = "#ff7042";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff7042";
  ctx.beginPath();
  ctx.moveTo(0,-13); ctx.lineTo(8,-3); ctx.lineTo(5,10); ctx.lineTo(-6,11); ctx.lineTo(-9,-2); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now-last)/1000, .033);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

addEventListener("resize", resize);
function setKeyboardKey(event, pressed) {
  const code = event.code || "";
  const key = event.key ? event.key.toLowerCase() : "";
  const mappedKeys = [
    code === "KeyW" || key === "w",
    code === "KeyA" || key === "a",
    code === "KeyS" || key === "s",
    code === "KeyD" || key === "d",
    code === "ArrowUp" || key === "arrowup",
    code === "ArrowLeft" || key === "arrowleft",
    code === "ArrowDown" || key === "arrowdown",
    code === "ArrowRight" || key === "arrowright",
    code === "ShiftLeft" || code === "ShiftRight" || key === "shift"
  ];
  if (!mappedKeys.some(Boolean)) return;

  if (code === "KeyW" || key === "w" || code === "ArrowUp" || key === "arrowup") keys.w = pressed;
  if (code === "KeyA" || key === "a" || code === "ArrowLeft" || key === "arrowleft") keys.a = pressed;
  if (code === "KeyS" || key === "s" || code === "ArrowDown" || key === "arrowdown") keys.s = pressed;
  if (code === "KeyD" || key === "d" || code === "ArrowRight" || key === "arrowright") keys.d = pressed;
  if (code === "ShiftLeft" || code === "ShiftRight" || key === "shift") keys.shift = pressed;
  event.preventDefault();
}

addEventListener("keydown", event => setKeyboardKey(event, true));
addEventListener("keyup", event => setKeyboardKey(event, false));
addEventListener("blur", () => {
  Object.keys(keys).forEach(key => { keys[key] = false; });
});
launchButton.addEventListener("click", resetGame);
restartButton.addEventListener("click", resetGame);

document.querySelectorAll("[data-key]").forEach(button => {
  const key = button.dataset.key;
  const press = event => {
    event.preventDefault();
    try { button.setPointerCapture(event.pointerId); } catch (_) {}
    keys[key] = true;
    button.classList.add("active");
  };
  const release = event => {
    event.preventDefault();
    keys[key] = false;
    button.classList.remove("active");
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

const boostButton = document.getElementById("boostButton");
const pressBoost = event => {
  event.preventDefault();
  try { boostButton.setPointerCapture(event.pointerId); } catch (_) {}
  keys.shift = true;
  boostButton.classList.add("active");
};
const releaseBoost = event => {
  event.preventDefault();
  keys.shift = false;
  boostButton.classList.remove("active");
};
boostButton.addEventListener("pointerdown", pressBoost);
boostButton.addEventListener("pointerup", releaseBoost);
boostButton.addEventListener("pointercancel", releaseBoost);
boostButton.addEventListener("lostpointercapture", releaseBoost);
boostButton.addEventListener("pointerleave", releaseBoost);
document.getElementById("brandButton").addEventListener("click", () => {
  running = false; ended = false;
  briefing.classList.remove("hidden");
  resultPanel.classList.remove("visible");
});
document.getElementById("soundButton").addEventListener("click", e => e.currentTarget.classList.toggle("muted"));

resize();
updateHud();
requestAnimationFrame(loop);
