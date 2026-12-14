import { existsSync, readFileSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import path from "node:path";
import { chromium, type Browser, type Page } from "@playwright/test";
import {
  INTRO_DURATION_MS,
  OUTRO_DURATION_MS,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type TutorialEpisode,
} from "./types";
import { ROOT_DIR, ensureDirs } from "./audio-manifest";

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function loadBrandLogoDataUri(): string {
  const candidates = [
    path.resolve(process.cwd(), "src", "assets", "brand.png"),
    path.resolve(process.cwd(), "public", "mindware.png"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      const b64 = readFileSync(p).toString("base64");
      return `data:image/png;base64,${b64}`;
    }
  }
  return "";
}

const OUTFIT_FONT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap');
`;

const SHARED_MOTION_MATH_JS = `
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const seg = (t, start, dur) => clamp01((t - start) / dur);
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeOutQuint = (x) => 1 - Math.pow(1 - x, 5);
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const easeOutBack = (x, s = 1.35) => {
    const t = x - 1;
    return 1 + (s + 1) * t * t * t + s * t * t;
  };
  const easeInCubic = (x) => x * x * x;
  const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
`;

function buildIntroHtml(episode: TutorialEpisode, logoUri: string): string {
  const chips = episode.roles
    .map(
      (r, idx) =>
        `<span class="chip" data-chip-idx="${idx}"><span class="chip-dot"></span>${escapeHtml(r)}</span>`,
    )
    .join("");

  return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8" />
<style>
  ${OUTFIT_FONT_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${VIDEO_WIDTH}px;
    height: ${VIDEO_HEIGHT}px;
    font-family: "Outfit", "Segoe UI", system-ui, -apple-system, sans-serif;
    background: #FCFCFC;
    color: #18181B;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .bg-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(153, 86, 246, 0.055) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(153, 86, 246, 0.055) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, black 40%, transparent 100%);
    -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, black 40%, transparent 100%);
    opacity: 0;
  }
  .orb-1 {
    position: absolute;
    right: -130px;
    top: -150px;
    width: 660px;
    height: 660px;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(153, 86, 246, 0.20) 0%, rgba(153, 86, 246, 0) 70%);
    will-change: transform, opacity;
  }
  .orb-2 {
    position: absolute;
    left: 90px;
    bottom: -210px;
    width: 580px;
    height: 580px;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(22, 163, 74, 0.10) 0%, rgba(22, 163, 74, 0) 70%);
    will-change: transform, opacity;
  }
  .accent-bar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 14px;
    background: linear-gradient(180deg, #9956F6 0%, #7A45C5 55%, #5B21B6 100%);
    transform-origin: top center;
    transform: scaleY(0);
  }
  .stage { position: relative; z-index: 2; will-change: transform, opacity; }
  .card {
    width: 1520px;
    padding: 84px 96px 76px 96px;
    background: #FFFFFF;
    border: 1px solid #E4E4E7;
    border-radius: 16px;
    box-shadow: 0 28px 80px rgba(24, 24, 27, 0.08), 0 4px 18px rgba(153, 86, 246, 0.07);
    display: flex;
    flex-direction: column;
    gap: 30px;
    position: relative;
    overflow: hidden;
    opacity: 0;
    will-change: transform, opacity, filter;
  }
  .card-top-rule {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, #9956F6 0%, #5B21B6 65%, rgba(153, 86, 246, 0.15) 100%);
    transform-origin: left center;
    transform: scaleX(0);
  }
  .card-sheen {
    position: absolute;
    top: -30%; left: -40%;
    width: 34%; height: 160%;
    background: linear-gradient(105deg, rgba(153,86,246,0) 0%, rgba(153,86,246,0.06) 50%, rgba(153,86,246,0) 100%);
    transform: skewX(-18deg);
    pointer-events: none;
  }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 18px; }
  .brand-logo-wrap {
    width: 60px; height: 60px;
    border-radius: 14px;
    background: #F3EEFF;
    border: 1px solid rgba(153, 86, 246, 0.25);
    display: flex; align-items: center; justify-content: center;
    padding: 10px;
    opacity: 0;
  }
  .brand-logo-wrap img { width: 100%; height: 100%; object-fit: contain; }
  .brand-text-wrap { display: flex; flex-direction: column; gap: 2px; opacity: 0; }
  .brand-name { font-size: 28px; font-weight: 600; letter-spacing: -0.02em; color: #18181B; }
  .brand-sub { font-size: 15px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #9956F6; }
  .episode-pill {
    display: inline-flex; align-items: center; gap: 10px;
    padding: 11px 24px;
    border-radius: 9999px;
    background: #5B21B6;
    color: #FFFFFF;
    font-size: 20px; font-weight: 600; letter-spacing: 0.02em;
    box-shadow: 0 8px 22px rgba(91, 33, 182, 0.24);
    opacity: 0;
  }
  .episode-dot { width: 9px; height: 9px; border-radius: 9999px; background: #DDD6FE; }
  .mask-box { overflow: hidden; padding: 4px 0; }
  .title { font-size: 62px; line-height: 1.12; font-weight: 600; letter-spacing: -0.025em; color: #18181B; max-width: 1280px; opacity: 0; }
  .subtitle { font-size: 27px; line-height: 1.44; font-weight: 400; color: #52525B; max-width: 1190px; opacity: 0; }
  .divider { height: 1px; background: #E4E4E7; transform-origin: left center; transform: scaleX(0); margin-top: 6px; }
  .footer { display: flex; align-items: center; justify-content: space-between; }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; }
  .chip {
    display: inline-flex; align-items: center; gap: 9px;
    padding: 9px 18px;
    border-radius: 9999px;
    background: #F4F4F5;
    border: 1px solid #E4E4E7;
    color: #27272A;
    font-size: 19px; font-weight: 500;
    opacity: 0;
  }
  .chip-dot { width: 7px; height: 7px; border-radius: 9999px; background: #9956F6; }
  .meta { font-size: 19px; color: #71717A; font-weight: 500; opacity: 0; }
  .progress-track { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: rgba(153, 86, 246, 0.08); }
  .progress-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #5B21B6 0%, #9956F6 100%); transform-origin: left center; transform: scaleX(0); }
</style>
</head>
<body>
  <div class="bg-grid" id="bgGrid"></div>
  <div class="orb-1" id="orb1"></div>
  <div class="orb-2" id="orb2"></div>
  <div class="accent-bar" id="accentBar"></div>
  <div class="stage" id="stage">
    <div class="card" id="card">
      <div class="card-top-rule" id="topRule"></div>
      <div class="card-sheen" id="sheen"></div>
      <div class="top">
        <div class="brand">
          <div class="brand-logo-wrap" id="brandLogo">
            ${logoUri ? `<img src="${logoUri}" alt="Mindware" />` : `<span style="font-weight:700;color:#9956F6;font-size:24px;">M</span>`}
          </div>
          <div class="brand-text-wrap" id="brandText">
            <span class="brand-name">Mindware Affiliate</span>
            <span class="brand-sub">Mindgest Partners Program · Guia Oficial</span>
          </div>
        </div>
        <span class="episode-pill" id="epPill"><span class="episode-dot"></span>Episódio ${escapeHtml(episode.number)}</span>
      </div>
      <div class="mask-box">
        <h1 class="title" id="title">${escapeHtml(episode.title)}</h1>
      </div>
      <div class="mask-box">
        <p class="subtitle" id="subtitle">${escapeHtml(episode.subtitle)}</p>
      </div>
      <div class="divider" id="divider"></div>
      <div class="footer">
        <div class="chips" id="chips">${chips}</div>
        <div class="meta" id="meta">${episode.privacyShield ? "Ambiente de Demonstração (Dados Fictícios) · Mindware" : "Portal do Parceiro · Mindware"}</div>
      </div>
      <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
    </div>
  </div>
<script>
(() => {
${SHARED_MOTION_MATH_JS}
const DUR = ${INTRO_DURATION_MS};
const $ = (id) => document.getElementById(id);
const chipEls = Array.from(document.querySelectorAll('.chip'));

window.__setTime = (t) => {
  const totalP = clamp01(t / DUR);
  const bgIn = easeOutCubic(seg(t, 0, 500));
  const bgOut = 1 - easeInCubic(seg(t, DUR - 460, 460));
  const ambOp = bgIn * bgOut;
  $('bgGrid').style.opacity = String(0.85 * ambOp);
  $('orb1').style.opacity = String(ambOp);
  $('orb1').style.transform = 'translate3d(' + lerp(28, -36, totalP) + 'px,' + lerp(-18, 22, totalP) + 'px,0) scale(' + lerp(0.95, 1.06, easeInOutSine(totalP)) + ')';
  $('orb2').style.opacity = String(ambOp);
  $('orb2').style.transform = 'translate3d(' + lerp(-24, 34, totalP) + 'px,' + lerp(20, -16, totalP) + 'px,0)';

  const barIn = easeOutExpo(seg(t, 0, 520));
  $('accentBar').style.transform = 'scaleY(' + barIn + ')';
  $('accentBar').style.opacity = String(bgOut);

  const cardIn = easeOutQuint(seg(t, 80, 620));
  const exitP = easeInCubic(seg(t, DUR - 460, 460));
  const cardY = lerp(28, 0, cardIn) + lerp(0, -18, exitP);
  const cardScale = lerp(0.962, 1, cardIn) * lerp(1, 0.985, exitP);
  const cardBlur = lerp(3.5, 0, clamp01(cardIn * 1.4));
  $('card').style.opacity = String(clamp01(cardIn * 1.25) * (1 - exitP));
  $('card').style.transform = 'translate3d(0,' + cardY.toFixed(2) + 'px,0) scale(' + cardScale.toFixed(4) + ')';
  $('card').style.filter = cardBlur > 0.05 ? 'blur(' + cardBlur.toFixed(2) + 'px)' : 'none';

  $('topRule').style.transform = 'scaleX(' + easeOutExpo(seg(t, 200, 680)) + ')';
  $('sheen').style.left = lerp(-42, 118, easeInOutSine(seg(t, 520, 1450))) + '%';

  const logoP = easeOutBack(seg(t, 210, 440), 1.3);
  $('brandLogo').style.opacity = String(clamp01(seg(t, 210, 220)));
  $('brandLogo').style.transform = 'scale(' + lerp(0.84, 1, logoP).toFixed(4) + ')';

  const bTxtP = easeOutQuint(seg(t, 320, 460));
  $('brandText').style.opacity = String(bTxtP);
  $('brandText').style.transform = 'translate3d(' + lerp(-14, 0, bTxtP).toFixed(2) + 'px,0,0)';

  const pillP = easeOutBack(seg(t, 400, 440), 1.15);
  $('epPill').style.opacity = String(clamp01(seg(t, 400, 240)));
  $('epPill').style.transform = 'translate3d(' + lerp(16, 0, pillP).toFixed(2) + 'px,0,0) scale(' + lerp(0.93, 1, pillP).toFixed(4) + ')';

  const titleP = easeOutQuint(seg(t, 420, 620));
  $('title').style.opacity = String(clamp01(titleP * 1.3));
  $('title').style.transform = 'translate3d(0,' + lerp(36, 0, titleP).toFixed(2) + 'px,0)';

  const subP = easeOutQuint(seg(t, 580, 560));
  $('subtitle').style.opacity = String(clamp01(subP * 1.3));
  $('subtitle').style.transform = 'translate3d(0,' + lerp(26, 0, subP).toFixed(2) + 'px,0)';

  $('divider').style.transform = 'scaleX(' + easeOutExpo(seg(t, 760, 480)) + ')';

  chipEls.forEach((el, i) => {
    const cp = easeOutQuint(seg(t, 840 + i * 60, 380));
    el.style.opacity = String(cp);
    el.style.transform = 'translate3d(0,' + lerp(14, 0, cp).toFixed(2) + 'px,0) scale(' + lerp(0.94, 1, cp).toFixed(3) + ')';
  });

  const metaP = easeOutCubic(seg(t, 960, 420));
  $('meta').style.opacity = String(metaP);
  $('meta').style.transform = 'translate3d(' + lerp(12, 0, metaP).toFixed(2) + 'px,0,0)';

  $('progressFill').style.transform = 'scaleX(' + seg(t, 920, DUR - 1420).toFixed(4) + ')';
};
window.__setTime(0);
})();
</script>
</body>
</html>`;
}

function buildOutroHtml(episode: TutorialEpisode, logoUri: string): string {
  const isFinal = episode.number === "06";
  const subText = isFinal
    ? "Série Completa Concluída · Mindgest Partners Program · Mindware"
    : "Mindware Affiliate — Mindgest Partners Program · Mindware";

  return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8" />
<style>
  ${OUTFIT_FONT_CSS}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${VIDEO_WIDTH}px;
    height: ${VIDEO_HEIGHT}px;
    font-family: "Outfit", "Segoe UI", system-ui, -apple-system, sans-serif;
    background: radial-gradient(ellipse 85% 80% at 50% 44%, #26164A 0%, #140D26 58%, #0C0818 100%);
    color: #FAFAFA;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .glow {
    position: absolute; width: 860px; height: 860px; border-radius: 9999px;
    background: radial-gradient(circle, rgba(153, 86, 246, 0.28) 0%, rgba(91, 33, 182, 0.14) 42%, rgba(20, 13, 38, 0) 70%);
    will-change: transform, opacity;
  }
  .ring { position: absolute; border-radius: 9999px; border: 1px solid rgba(221, 214, 254, 0.16); pointer-events: none; will-change: transform, opacity; }
  .ring-1 { width: 520px; height: 520px; border-style: dashed; border-color: rgba(153, 86, 246, 0.22); }
  .ring-2 { width: 760px; height: 760px; border-color: rgba(221, 214, 254, 0.10); }
  .wrap {
    position: relative; z-index: 2;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    gap: 24px; max-width: 1240px; padding: 0 48px;
    will-change: transform, opacity;
  }
  .logo-box {
    width: 108px; height: 108px; border-radius: 24px;
    background: rgba(255, 255, 255, 0.95);
    border: 1px solid rgba(221, 214, 254, 0.5);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45), 0 0 42px rgba(153, 86, 246, 0.25);
    display: flex; align-items: center; justify-content: center;
    padding: 16px;
    opacity: 0;
  }
  .logo-box img { width: 100%; height: 100%; object-fit: contain; }
  .kicker-row {
    display: inline-flex; align-items: center; gap: 12px;
    padding: 9px 22px; border-radius: 9999px;
    background: rgba(153, 86, 246, 0.18);
    border: 1px solid rgba(221, 214, 254, 0.30);
    opacity: 0;
  }
  .check-svg { width: 22px; height: 22px; }
  .check-circle { fill: rgba(22, 163, 74, 0.25); stroke: #4ADE80; stroke-width: 2; }
  .check-mark { fill: none; stroke: #4ADE80; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 24; stroke-dashoffset: 24; }
  .kicker { font-size: 19px; letter-spacing: 0.14em; text-transform: uppercase; color: #DDD6FE; font-weight: 600; }
  .mask-box { overflow: hidden; padding: 4px 0; }
  .title { font-size: 54px; line-height: 1.15; font-weight: 600; letter-spacing: -0.02em; color: #FFFFFF; opacity: 0; }
  .center-rule { width: 240px; height: 3px; border-radius: 9999px; background: linear-gradient(90deg, rgba(153,86,246,0) 0%, #9956F6 50%, rgba(153,86,246,0) 100%); transform: scaleX(0); }
  .sub { font-size: 24px; color: #D4D4D8; font-weight: 400; opacity: 0; }
</style>
</head>
<body>
  <div class="glow" id="glow"></div>
  <div class="ring ring-1" id="ring1"></div>
  <div class="ring ring-2" id="ring2"></div>
  <div class="wrap" id="wrap">
    <div class="logo-box" id="logoBox">${logoUri ? `<img src="${logoUri}" alt="Mindware" />` : `<span style="font-weight:700;color:#9956F6;font-size:40px;">M</span>`}</div>
    <div class="kicker-row" id="kickerRow">
      <svg class="check-svg" viewBox="0 0 24 24">
        <circle class="check-circle" cx="12" cy="12" r="10"/>
        <path class="check-mark" id="checkMark" d="M7.5 12.4L10.6 15.4L16.8 9.2"/>
      </svg>
      <span class="kicker" id="kicker">Tutorial Concluído · Episódio ${escapeHtml(episode.number)}</span>
    </div>
    <div class="mask-box">
      <h1 class="title" id="title">${escapeHtml(episode.title)}</h1>
    </div>
    <div class="center-rule" id="centerRule"></div>
    <p class="sub" id="sub">${escapeHtml(subText)}</p>
  </div>
<script>
(() => {
${SHARED_MOTION_MATH_JS}
const DUR = ${OUTRO_DURATION_MS};
const $ = (id) => document.getElementById(id);

window.__setTime = (t) => {
  const totalP = clamp01(t / DUR);
  const inFade = easeOutCubic(seg(t, 0, 320));
  const exitP = easeInCubic(seg(t, DUR - 480, 480));
  const env = inFade * (1 - exitP);

  $('glow').style.opacity = String(env);
  $('glow').style.transform = 'scale(' + lerp(0.88, 1.08, easeInOutSine(totalP)).toFixed(4) + ')';
  $('ring1').style.opacity = String(0.9 * env);
  $('ring1').style.transform = 'scale(' + lerp(0.90, 1.04, easeOutQuint(seg(t, 0, 1200))).toFixed(4) + ') rotate(' + lerp(-8, 10, totalP).toFixed(2) + 'deg)';
  $('ring2').style.opacity = String(0.7 * env);
  $('ring2').style.transform = 'scale(' + lerp(0.94, 1.08, totalP).toFixed(4) + ') rotate(' + lerp(6, -6, totalP).toFixed(2) + 'deg)';

  $('wrap').style.opacity = String(1 - exitP);
  $('wrap').style.transform = 'scale(' + lerp(1, 0.978, exitP).toFixed(4) + ')';

  const boxP = easeOutBack(seg(t, 70, 520), 1.25);
  $('logoBox').style.opacity = String(clamp01(seg(t, 70, 260)));
  $('logoBox').style.transform = 'translate3d(0,' + lerp(18, 0, boxP).toFixed(2) + 'px,0) scale(' + lerp(0.88, 1, boxP).toFixed(4) + ')';

  const kRowP = easeOutQuint(seg(t, 340, 440));
  $('kickerRow').style.opacity = String(kRowP);
  $('kickerRow').style.transform = 'translate3d(0,' + lerp(14, 0, kRowP).toFixed(2) + 'px,0) scale(' + lerp(0.95, 1, kRowP).toFixed(3) + ')';
  $('kicker').style.letterSpacing = lerp(0.22, 0.14, kRowP).toFixed(3) + 'em';

  $('checkMark').style.strokeDashoffset = (24 * (1 - easeOutExpo(seg(t, 440, 460)))).toFixed(2);

  const titleP = easeOutQuint(seg(t, 480, 560));
  $('title').style.opacity = String(clamp01(titleP * 1.3));
  $('title').style.transform = 'translate3d(0,' + lerp(32, 0, titleP).toFixed(2) + 'px,0)';

  $('centerRule').style.transform = 'scaleX(' + easeOutExpo(seg(t, 720, 460)).toFixed(4) + ')';

  const subP = easeOutCubic(seg(t, 820, 440));
  $('sub').style.opacity = String(subP);
  $('sub').style.transform = 'translate3d(0,' + lerp(14, 0, subP).toFixed(2) + 'px,0)';
};
window.__setTime(0);
})();
</script>
</body>
</html>`;
}

function ensureStingerAudio(kind: "intro" | "outro", durationSec: number): string {
  const cardsDir = path.join(ROOT_DIR, ".cache", "cards");
  const wavPath = path.join(cardsDir, `stinger-${kind}-v4-${Math.round(durationSec * 1000)}.wav`);
  if (existsSync(wavPath)) return wavPath;

  const expr =
    kind === "intro"
      ? "0.16*sin(2*PI*523.25*t)*exp(-3.4*max(0,t-0.16))*between(t,0.16,2.5)" +
        "+0.05*sin(2*PI*1046.5*t)*exp(-5.2*max(0,t-0.16))*between(t,0.16,2.2)" +
        "+0.14*sin(2*PI*783.99*t)*exp(-3.2*max(0,t-0.36))*between(t,0.36,2.7)" +
        "+0.04*sin(2*PI*1567.98*t)*exp(-5.0*max(0,t-0.36))*between(t,0.36,2.3)" +
        "+0.12*sin(2*PI*987.77*t)*exp(-2.8*max(0,t-0.56))*between(t,0.56,3.0)" +
        "+0.09*sin(2*PI*261.63*t)*exp(-2.2*max(0,t-0.16))*between(t,0.16,2.6)"
      : "0.14*sin(2*PI*783.99*t)*exp(-3.4*max(0,t-0.10))*between(t,0.10,2.2)" +
        "+0.14*sin(2*PI*659.25*t)*exp(-3.2*max(0,t-0.28))*between(t,0.28,2.4)" +
        "+0.16*sin(2*PI*523.25*t)*exp(-2.5*max(0,t-0.48))*between(t,0.48,2.7)" +
        "+0.09*sin(2*PI*261.63*t)*exp(-2.1*max(0,t-0.48))*between(t,0.48,2.7)";

  const fadeOutSt = Math.max(0.5, durationSec - 0.55).toFixed(2);
  execFileSync(
    "ffmpeg",
    [
      "-y", "-f", "lavfi",
      "-i", `aevalsrc='${expr}|${expr}':s=48000:d=${durationSec.toFixed(2)}`,
      "-af", `lowpass=f=3200,highpass=f=120,afade=t=in:st=0:d=0.06,afade=t=out:st=${fadeOutSt}:d=0.50,volume=0.55`,
      "-ar", "48000", "-ac", "2", wavPath,
    ],
    { stdio: "pipe" },
  );
  return wavPath;
}

async function renderAnimatedCardToMp4(
  page: Page,
  html: string,
  outMp4Path: string,
  durationMs: number,
  stingerWavPath: string,
): Promise<void> {
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const totalFrames = Math.round((durationMs / 1000) * VIDEO_FPS);
  const frameStepMs = 1000 / VIDEO_FPS;

  const ff = spawn(
    "ffmpeg",
    [
      "-y", "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(VIDEO_FPS),
      "-i", "pipe:0", "-i", stingerWavPath,
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
      "-r", String(VIDEO_FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-shortest", "-movflags", "+faststart", outMp4Path,
    ],
    { stdio: ["pipe", "ignore", "pipe"] },
  );

  let stderr = "";
  ff.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });

  const ffDone = new Promise<void>((resolve, reject) => {
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg card render failed (code ${code}): ${stderr.slice(-500)}`));
    });
  });

  for (let i = 0; i < totalFrames; i++) {
    const tMs = Math.min(durationMs, i * frameStepMs);
    await page.evaluate((ms) => {
      (window as unknown as { __setTime: (n: number) => void }).__setTime(ms);
    }, tMs);
    const buf = await page.screenshot({ type: "jpeg", quality: 94 });
    if (!ff.stdin.write(buf)) {
      await new Promise<void>((resolve) => ff.stdin.once("drain", resolve));
    }
  }
  ff.stdin.end();
  await ffDone;
}

export interface CardRendererSession {
  browser: Browser;
  page: Page;
  close: () => Promise<void>;
}

export async function openCardRenderer(): Promise<CardRendererSession> {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT } });
  return { browser, page, close: async () => { await browser.close(); } };
}

export async function generateBrandCards(
  episode: TutorialEpisode,
  session?: CardRendererSession,
): Promise<{ introMp4: string; outroMp4: string }> {
  ensureDirs();
  const cardsDir = path.join(ROOT_DIR, ".cache", "cards");
  const introMp4 = path.join(cardsDir, `${episode.slug}-intro.mp4`);
  const outroMp4 = path.join(cardsDir, `${episode.slug}-outro.mp4`);

  const introWav = ensureStingerAudio("intro", INTRO_DURATION_MS / 1000);
  const outroWav = ensureStingerAudio("outro", OUTRO_DURATION_MS / 1000);
  const logoUri = loadBrandLogoDataUri();

  const ownSession = session ? null : await openCardRenderer();
  const page = (session ?? ownSession)!.page;
  try {
    await renderAnimatedCardToMp4(page, buildIntroHtml(episode, logoUri), introMp4, INTRO_DURATION_MS, introWav);
    await renderAnimatedCardToMp4(page, buildOutroHtml(episode, logoUri), outroMp4, OUTRO_DURATION_MS, outroWav);
  } finally {
    if (ownSession) await ownSession.close();
  }

  return { introMp4, outroMp4 };
}
