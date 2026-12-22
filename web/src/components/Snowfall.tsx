import { useEffect, useRef, useState } from "react";
import { Snowflake } from "lucide-react";

const motionQuery = "(prefers-reduced-motion: reduce)";
const preference = "vervin_snowfall_off";

// Each particle reuses one of three pre-rendered shapes. The pale blue rim
// keeps the snow visible against Vervin's cream background.
function makeSprite(kind: "dot" | "soft" | "crystal") {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const pen = tile.getContext("2d");
  if (!pen) return tile;
  pen.translate(32, 32);
  if (kind === "crystal") {
    pen.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const x = Math.sin(angle), y = Math.cos(angle);
      pen.moveTo(0, 0);
      pen.lineTo(25 * x, 25 * y);
      pen.moveTo(19 * x - 6 * y, 19 * y + 6 * x);
      pen.lineTo(13 * x, 13 * y);
      pen.lineTo(19 * x + 6 * y, 19 * y - 6 * x);
    }
    pen.lineCap = pen.lineJoin = "round";
    pen.strokeStyle = "rgba(93, 144, 206, .83)";
    pen.lineWidth = 8.2;
    pen.stroke();
    pen.strokeStyle = "#fff";
    pen.lineWidth = 4.5;
    pen.stroke();
  } else {
    const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 31);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(kind === "soft" ? .28 : .53, "#ffffffed");
    glow.addColorStop(.72, "rgba(112, 162, 218, .61)");
    glow.addColorStop(1, "rgba(123, 170, 219, 0)");
    pen.fillStyle = glow;
    pen.fillRect(-32, -32, 64, 64);
  }
  return tile;
}

function animate(canvas: HTMLCanvasElement, density: number, speed: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dot = makeSprite("dot"), soft = makeSprite("soft"), crystal = makeSprite("crystal");
  let width = 0, height = 0, clock = 0, frame = 0;
  let last: number | null = null;
  let flakes: ReturnType<typeof drop>[] = [];

  function drop(scatter: boolean) {
    const depth = Math.random();
    const detailed = Math.random() < .13;
    const compact = width < 700;
    const size = detailed ? (compact ? 13 : 17) + 10 * depth : 4 + 7 * depth * depth;
    return {
      x: Math.random() * (width + 48) - 24,
      y: scatter ? Math.random() * height : -size,
      phase: Math.random() * 2 * Math.PI,
      fall: (39 + depth * 70) * (compact ? .84 : 1),
      sway: 6 + Math.random() * 15,
      rate: .55 + Math.random() * .65,
      spin: (Math.random() - .5) * 1.2,
      alpha: .76 + .23 * depth,
      sprite: detailed ? crystal : depth > .88 ? soft : dot,
      size,
    };
  }

  function draw(dt: number) {
    if (!ctx) return;
    clock += dt;
    ctx.clearRect(0, 0, width, height);
    const wind = 5 + 9 * Math.sin(clock * .45);
    for (let i = 0; i < flakes.length; i++) {
      let f = flakes[i];
      f.y += f.fall * dt;
      f.x += wind * dt;
      if (f.x > width + 24) f.x -= width + 48;
      if (f.x < -24) f.x += width + 48;
      if (f.y > height + f.size) f = flakes[i] = drop(false);
      const x = f.x + Math.sin(f.phase + f.rate * clock) * f.sway;
      const radius = f.size / 2;
      // Keep the middle of the reading area calmer than the margins.
      const edge = Math.min(1, Math.abs(x / width - .5) * 2.75);
      ctx.globalAlpha = f.alpha * (.45 + .55 * edge);
      if (f.sprite === crystal) {
        ctx.save();
        ctx.translate(x, f.y);
        ctx.rotate(f.phase + clock * f.spin);
        ctx.drawImage(crystal, -radius, -radius, f.size, f.size);
        ctx.restore();
      } else {
        ctx.drawImage(f.sprite, x - radius, f.y - radius, f.size, f.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    if (!ctx) return;
    const oldWidth = width, oldHeight = height;
    width = Math.max(1, canvas.clientWidth || window.innerWidth);
    height = Math.max(1, canvas.clientHeight || window.innerHeight);
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3500000 / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    // Keep existing flakes in place when the mobile browser toolbar retracts.
    for (const f of flakes) {
      f.x *= width / oldWidth;
      f.y *= height / oldHeight;
    }
    const count = Math.max(0, Math.round(Math.min(360, Math.max(52, width * height / 5050) * density)));
    if (flakes.length > count) flakes.length = count;
    while (flakes.length < count) flakes.push(drop(true));
    draw(0);
  }

  function tick(now: number) {
    if (last === null) last = now;
    const elapsed = now - last;
    if (elapsed >= (width < 700 ? 32 : 15)) {
      draw(Math.min(elapsed, 80) * .001 * speed);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function visibility() {
    cancelAnimationFrame(frame);
    last = null;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  }
  resize();
  visibility();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", visibility);
  };
}

// Example customization on the homepage: <Snowfall density={1.2} speed={0.9} />
export function Snowfall({ density = 1, speed = 1 }: { density?: number; speed?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(() => {
    if (window.matchMedia(motionQuery).matches) return false;
    try { return localStorage.getItem(preference) !== "1"; }
    catch { return true; }
  });
  const [suppressed, setSuppressed] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia(motionQuery);
    const quiet = window.matchMedia("print, (forced-colors: active)");
    function updateMotion() {
      if (motion.matches) setEnabled(false);
    }
    function updateQuiet() { setSuppressed(quiet.matches); }
    updateQuiet();
    motion.addEventListener("change", updateMotion);
    quiet.addEventListener("change", updateQuiet);
    return () => {
      motion.removeEventListener("change", updateMotion);
      quiet.removeEventListener("change", updateQuiet);
    };
  }, []);

  useEffect(() => {
    if (enabled && !suppressed && canvas.current) return animate(canvas.current, density, speed);
  }, [enabled, suppressed, density, speed]);

  function toggle() {
    setEnabled(!enabled);
    try {
      if (enabled) localStorage.setItem(preference, "1");
      else localStorage.removeItem(preference);
    } catch { /* The control also works when storage is unavailable. */ }
  }

  if (suppressed) return null;
  return (
    <>
      {enabled && (
        <canvas ref={canvas} aria-hidden="true" data-vervin-snow=""
          style={{
            position: "fixed", inset: 0, width: "100%", height: "100%",
            pointerEvents: "none", userSelect: "none", zIndex: 15,
          }}
        />
      )}
      <button
        type="button"
        aria-label="Falling snow"
        aria-pressed={enabled}
        title={enabled ? "Turn off snowfall" : "Turn on snowfall"}
        onClick={toggle}
        style={{
          position: "fixed", left: "max(10px, env(safe-area-inset-left))",
          bottom: "max(12px, env(safe-area-inset-bottom))", zIndex: 16,
          display: "grid", placeItems: "center", width: 44, height: 44,
          padding: 0, borderRadius: "50%", border: "1px solid #d9deed",
          color: enabled ? "var(--p-accent, #5b21b6)" : "#606976",
          background: "rgba(255,255,255,.96)", boxShadow: "0 2px 10px #233e6f20",
          cursor: "pointer", touchAction: "manipulation",
        }}
      >
        <Snowflake size={23} strokeWidth={1.7} aria-hidden="true" />
        {!enabled && <span aria-hidden="true" style={{
          position: "absolute", width: 28, height: 2, borderRadius: 2,
          background: "currentColor", transform: "rotate(45deg)", boxShadow: "0 0 0 1px white",
        }} />}
      </button>
    </>
  );
}
