const OFFLINE_HTML = `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Internet is off — CollegeEvent</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: #070914;
      color: #F3F5FB;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .ticket {
      width: 100%;
      max-width: 440px;
      border-radius: 24px;
      background: #F3F5FB;
      color: #0A1024;
      overflow: hidden;
      border: 1px solid rgba(226, 232, 255, 0.28);
      box-shadow: 0 24px 56px -22px rgba(0, 0, 0, 0.65);
    }
    .head {
      padding: 14px 20px 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(10, 16, 36, 0.1);
      font-weight: 800;
      font-size: 14px;
    }
    .sig { display: flex; align-items: flex-end; gap: 3px; }
    .bar { width: 2.5px; border-radius: 99px; background: #DC2229; animation: sig 1.3s ease-in-out infinite; }
    .b1 { height: 5px; } .b2 { height: 8px; animation-delay: 0.15s; }
    .b3 { height: 11px; animation-delay: 0.3s; } .b4 { height: 14px; animation-delay: 0.45s; }
    .off-lbl { font-family: ui-monospace, monospace; font-size: 11px; color: #DC2229; margin-left: 6px; }
    .ticker-wrap { background: #0A1024; color: #F3F5FB; padding: 6px 0; overflow: hidden; }
    .ticker {
      display: flex;
      width: max-content;
      font-family: ui-monospace, monospace;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.15em;
      animation: ticker 18s linear infinite;
    }
    .ticker span { padding: 0 16px; }
    .body { padding: 20px; }
    h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1; }
    p { margin-top: 8px; font-size: 13.5px; line-height: 1.55; color: #5A6382; }
    .btn {
      margin-top: 16px;
      border: 0;
      border-radius: 12px;
      background: #DC2229;
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      padding: 10px 18px;
      cursor: pointer;
    }
    .tear {
      position: relative;
      margin: 18px 0;
      border-top: 2px dashed rgba(10, 16, 36, 0.16);
    }
    .tear::before, .tear::after {
      content: "";
      position: absolute;
      top: -11px;
      width: 20px;
      height: 20px;
      border-radius: 999px;
      background: #070914;
    }
    .tear::before { left: -30px; }
    .tear::after { right: -30px; }
    .runner-box {
      border-radius: 16px;
      border: 1px solid rgba(10, 16, 36, 0.12);
      background: #E9EDF8;
      padding: 10px 12px;
    }
    .runner-head {
      display: flex;
      justify-content: space-between;
      font-family: ui-monospace, monospace;
      font-size: 10.5px;
      font-weight: 700;
      color: #5A6382;
      margin-bottom: 6px;
    }
    canvas { display: block; width: 100%; height: 112px; border-radius: 10px; background: #F6F8FD; border: 1px solid rgba(10, 16, 36, 0.1); cursor: pointer; }
    @keyframes sig { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
    @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
  </style>
</head>
<body>
  <main class="ticket">
    <div class="head">
      <span>CollegeEvent</span>
      <div style="display:flex;align-items:center">
        <div class="sig"><span class="bar b1"></span><span class="bar b2"></span><span class="bar b3"></span><span class="bar b4"></span></div>
        <span class="off-lbl">OFFLINE</span>
      </div>
    </div>
    <div class="ticker-wrap">
      <div class="ticker">
        <span>SIGNAL LOST • AUTO-CHECKING CONNECTION EVERY 5S • RECONNECT WI-FI OR DATA •</span>
        <span>SIGNAL LOST • AUTO-CHECKING CONNECTION EVERY 5S • RECONNECT WI-FI OR DATA •</span>
      </div>
    </div>
    <div class="body">
      <h1>Your internet is off.</h1>
      <p>Stay right here while your signal reconnects. We check automatically every 5 seconds.</p>
      <button id="retryBtn" type="button" class="btn" onclick="pingNow()">Check again (5s)</button>
      <div class="tear"></div>
      <div class="runner-box">
        <div class="runner-head">
          <span id="hint">STAGE RUNNER · TAP OR SPACE</span>
          <span id="sc">0000</span>
        </div>
        <canvas id="cv"></canvas>
      </div>
    </div>
  </main>
  <script>
    let sec = 5;
    function pingNow() {
      const b = document.getElementById("retryBtn");
      b.textContent = "Checking…";
      fetch("/?ping=" + Date.now(), { method: "HEAD", cache: "no-store" })
        .then(function(r){ if (r.ok) location.reload(); else sec = 5; })
        .catch(function(){ sec = 5; b.textContent = "Check again (5s)"; });
    }
    setInterval(function(){
      sec--;
      const b = document.getElementById("retryBtn");
      if (sec <= 0) { sec = 5; pingNow(); }
      else b.textContent = "Check again (" + sec + "s)";
    }, 1000);
    window.addEventListener("online", function () { location.reload(); });

    const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
    const W = 400, H = 120, dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    let phase = "idle", py = 0, vy = 0, speed = 4.8, dist = 0, obs = [], cd = 50, frame = 0;
    function jump() {
      if (phase !== "running") { phase = "running"; py = 0; vy = 10.6; speed = 4.8; dist = 0; obs = [{ x: 420, w: 15, h: 24 }]; cd = 70; document.getElementById("hint").textContent = "JUMP BARRIERS"; return; }
      if (py <= 0) vy = 10.6;
    }
    cv.addEventListener("click", jump);
    addEventListener("keydown", function(e){ if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); jump(); } });
    function loop() {
      frame++; ctx.clearRect(0, 0, W, H);
      if (phase === "running") {
        dist += 0.22; document.getElementById("sc").textContent = String(Math.floor(dist)).padStart(4, "0");
        speed = Math.min(8.6, 4.8 + dist * 0.012);
        if (py > 0 || vy > 0) { py += vy; vy -= 0.68; if (py < 0) { py = 0; vy = 0; } }
        if (--cd <= 0) { obs.push({ x: W + 20, w: 15, h: 22 }); cd = 50 + Math.floor(Math.random() * 44); }
        obs = obs.filter(function(o){ o.x -= speed; return o.x > -25; });
        for (const o of obs) {
          if (60 > o.x + 2 && 50 < o.x + o.w - 2 && 96 - py > 96 - o.h + 2) { phase = "over"; document.getElementById("hint").textContent = "TAP TO RETRY"; break; }
        }
      }
      ctx.strokeStyle = "rgba(10,16,36,0.22)"; ctx.beginPath(); ctx.moveTo(12, 96); ctx.lineTo(W - 12, 96); ctx.stroke();
      ctx.fillStyle = "#DC2229";
      for (const o of obs) { ctx.beginPath(); ctx.moveTo(o.x + o.w/2, 96 - o.h); ctx.lineTo(o.x + o.w, 96); ctx.lineTo(o.x, 96); ctx.fill(); }
      const top = 96 - 24 - py;
      ctx.fillStyle = "#0A1024"; ctx.fillRect(48, top, 14, 18);
      ctx.fillStyle = "#DC2229"; ctx.fillRect(48, top + 2, 14, 3);
      ctx.fillStyle = "#0A1024"; ctx.fillRect(50, top + 18, 3.5, 6); ctx.fillRect(57, top + 18, 3.5, 6);
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;

  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(event.request).catch(() => {
      return new Response(OFFLINE_HTML, {
        status: 503,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    })
  );
});
