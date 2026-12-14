import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Locator, type Page } from "@playwright/test";
import {
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type AudioSegmentMeta,
  type RecordedTimeline,
  type SceneHelpers,
  type TimelineEntry,
  type TutorialEpisode,
} from "./types";
import {
  clearHighlight,
  highlightLocator,
  installTutorialOverlay,
  smoothMoveToPoint,
  visualClickLocator,
} from "./cursor-overlay";
import { ROOT_DIR, ensureDirs } from "./audio-manifest";

export const APP_URL = process.env.TUTORIAL_APP_URL ?? "http://localhost:3002";
export const API_URL = process.env.TUTORIAL_API_URL ?? "http://localhost:3333/api";
export const PASSWORD = process.env.TUTORIAL_PASSWORD ?? "ParceiroDemo2026!";

export const PARTNER_ACCOUNTS = {
  demo: "parceiro.demo@example.com",
} as const;

function toLocator(page: Page, target: string | Locator): Locator {
  return typeof target === "string" ? page.locator(target).first() : target;
}

async function waitPageReadyImpl(page: Page, timeoutMs = 12_000): Promise<void> {
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: Math.min(timeoutMs, 7_000) }).catch(() => {});

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const busy = await page
      .evaluate(() => {
        const text = (document.body?.innerText ?? "").trim();
        if (text === "" || /^Carregando/i.test(text) || /^A carregar/i.test(text)) return true;
        const spinners = Array.from(document.querySelectorAll(".animate-spin"));
        for (const sp of spinners) {
          const rect = sp.getBoundingClientRect();
          if (rect.width >= 24 && rect.height >= 24 && rect.top > 120 && rect.top < 800 && rect.left > 350) {
            return true;
          }
        }
        return false;
      })
      .catch(() => false);
    if (!busy) break;
    await page.waitForTimeout(160);
  }
  await page.waitForTimeout(160);
}

interface SceneClockRef {
  sceneStartEpoch: number;
  audioDurationMs: number;
}

function createHelpers(page: Page, clock: SceneClockRef): SceneHelpers {
  const goto = async (targetPath: string, settleMs = 450) => {
    const url = targetPath.startsWith("http") ? targetPath : `${APP_URL}${targetPath}`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitPageReadyImpl(page, 12_000);
    if (settleMs > 0) await page.waitForTimeout(settleMs);
  };

  const loginAs = async (email: string, showForm = false) => {
    await page.context().clearCookies();
    await page.goto(`${APP_URL}/auth/login`, { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {}
    });
    await page.waitForLoadState("load").catch(() => {});
    await page.waitForLoadState("networkidle").catch(() => {});
    await page
      .waitForFunction(
        () => {
          const f = document.querySelector("form");
          return Boolean(f && Object.keys(f).some((k) => k.startsWith("__reactProps") || k.startsWith("__reactFiber")));
        },
        { timeout: 15_000 },
      )
      .catch(() => {});
    await page.waitForTimeout(300);
    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    const passInput = page.locator('input[type="password"], input[name="password"]').first();
    await emailInput.waitFor({ state: "visible", timeout: 15_000 });

    if (showForm) {
      await highlightLocator(page, emailInput, { timeout: 6_000 });
      await visualClickLocator(page, emailInput, { timeout: 6_000 });
      await emailInput.pressSequentially(email, { delay: 22 });
      await highlightLocator(page, passInput, { timeout: 6_000 });
      await visualClickLocator(page, passInput, { timeout: 6_000 });
      await passInput.pressSequentially(PASSWORD, { delay: 20 });
      const submitBtn = page.getByRole("button", { name: /^Entrar$/i }).first();
      await highlightLocator(page, submitBtn, { timeout: 6_000 });
      await visualClickLocator(page, submitBtn, { timeout: 6_000 });
    } else {
      await emailInput.fill(email);
      await passInput.fill(PASSWORD);
      await page.getByRole("button", { name: /^Entrar$/i }).first().click();
      await page.waitForTimeout(400);
      if (page.url().includes("?email=")) {
        await page.goto(`${APP_URL}/auth/login`, { waitUntil: "networkidle" }).catch(() => {});
        await page.waitForTimeout(800);
        await emailInput.fill(email);
        await passInput.fill(PASSWORD);
        await page.getByRole("button", { name: /^Entrar$/i }).first().click();
      }
    }

    await page.waitForURL((u) => !u.pathname.startsWith("/auth/login"), { waitUntil: "commit", timeout: 45_000 });
    await waitPageReadyImpl(page, 12_000);
    await clearHighlight(page);
  };

  const pace = async (fraction: number) => {
    if (clock.sceneStartEpoch <= 0 || clock.audioDurationMs <= 0) return;
    const clamped = Math.max(0, Math.min(0.98, fraction));
    const targetEpoch = clock.sceneStartEpoch + clamped * clock.audioDurationMs;
    const remaining = targetEpoch - Date.now();
    if (remaining > 20) await page.waitForTimeout(Math.round(remaining));
  };

  return {
    page,
    get audioDurationMs() {
      return clock.audioDurationMs;
    },
    pace,
    waitPageReady: (t?: number) => waitPageReadyImpl(page, t),
    async click(target, opts) {
      await visualClickLocator(page, toLocator(page, target), opts);
    },
    async highlight(target, opts) {
      const loc = toLocator(page, target);
      await highlightLocator(page, loc, opts);
      await page.waitForTimeout(opts?.durationMs ?? 800);
      await clearHighlight(page);
    },
    clearHighlight: () => clearHighlight(page),
    async type(target, text, opts) {
      const loc = toLocator(page, target);
      await visualClickLocator(page, loc);
      if (opts?.clear !== false) {
        await loc.press("Control+a");
        await loc.press("Backspace");
      }
      await loc.pressSequentially(text, { delay: opts?.delayMs ?? 28 });
    },
    async scrollBy(deltaY) {
      await page.evaluate((y) => window.scrollBy({ top: y, behavior: "smooth" }), deltaY);
      await page.waitForTimeout(550);
    },
    goto,
    loginAs,
    wait: (ms) => page.waitForTimeout(ms),
  };
}

export async function recordEpisode(
  episode: TutorialEpisode,
  segments: AudioSegmentMeta[],
): Promise<RecordedTimeline> {
  ensureDirs();
  const episodeRawDir = path.join(ROOT_DIR, "raw", episode.slug);
  mkdirSync(episodeRawDir, { recursive: true });

  const segMap = new Map(segments.map((s) => [s.sceneId, s]));
  const apiErrors: string[] = [];
  const pageErrors: string[] = [];

  const browser = await chromium.launch({
    headless: true,
    args: ["--disable-blink-features=AutomationControlled"],
  });

  const context = await browser.newContext({
    viewport: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
    deviceScaleFactor: 1,
    locale: "pt-PT",
    timezoneId: "Africa/Luanda",
    permissions: ["clipboard-read", "clipboard-write"],
    recordVideo: {
      dir: episodeRawDir,
      size: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
    },
  });

  const page = await context.newPage();
  const videoStartEpoch = Date.now();
  await installTutorialOverlay(page, { privacyShield: Boolean(episode.privacyShield) });

  page.on("pageerror", (err) => pageErrors.push(`${page.url()} -> ${err.message}`));
  page.on("response", (res) => {
    if (res.status() >= 500) {
      apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });

  const clock: SceneClockRef = { sceneStartEpoch: 0, audioDurationMs: 0 };
  const helpers = createHelpers(page, clock);
  const entries: TimelineEntry[] = [];
  let contentStartMs = 0;
  let contentEndMs = 0;
  let runningBodyMs = 0;
  let recordError: unknown = null;

  try {
    if (episode.setup) {
      await episode.setup(helpers);
    }

    // Only enforce zero API/JS errors on the actual recorded tutorial body (not pre-recording setup/login)
    apiErrors.length = 0;
    pageErrors.length = 0;

    await smoothMoveToPoint(page, VIDEO_WIDTH / 2, VIDEO_HEIGHT / 2, 120);
    contentStartMs = Math.max(0, Date.now() - videoStartEpoch);

    for (const scene of episode.scenes) {
      const seg = segMap.get(scene.id);
      if (!seg) throw new Error(`Segmento de áudio ausente para cena ${scene.id}`);

      clock.sceneStartEpoch = 0;
      clock.audioDurationMs = 0;
      if (scene.prepare) {
        await scene.prepare(helpers);
        await waitPageReadyImpl(page, 12_000);
        await clearHighlight(page);
      }

      const rawClipStartMs = Date.now() - videoStartEpoch;
      const audioOffsetMs = 150;
      const targetDurationMs = Math.max(
        seg.durationMs + audioOffsetMs + (scene.padAfterMs ?? 450),
        scene.minVisualMs ?? 0,
      );

      clock.sceneStartEpoch = Date.now();
      clock.audioDurationMs = seg.durationMs;

      try {
        await scene.action(helpers);
      } catch (err) {
        console.error(`❌ Erro na cena ${episode.slug} :: ${scene.id}:`, err);
        throw err;
      }

      await clearHighlight(page);
      const actionDurationMs = Date.now() - clock.sceneStartEpoch;

      const remaining = targetDurationMs - actionDurationMs;
      if (remaining > 0) {
        await page.waitForTimeout(remaining);
      }

      const rawClipEndMs = Date.now() - videoStartEpoch;
      const clipDurationMs = rawClipEndMs - rawClipStartMs;
      const audioEndRelMs = audioOffsetMs + seg.durationMs;
      const overrunMs = Math.max(0, actionDurationMs - audioEndRelMs);
      const frozenTailMs = Math.max(0, clipDurationMs - actionDurationMs);

      const startMs = runningBodyMs;
      const endMs = startMs + clipDurationMs;
      runningBodyMs = endMs;

      const audioStartMs = startMs + audioOffsetMs;
      const caption = (scene.caption ?? seg.caption).trim();

      entries.push({
        sceneId: scene.id,
        title: scene.title,
        startMs,
        endMs,
        rawClipStartMs,
        rawClipEndMs,
        audioStartMs,
        audioDurationMs: seg.durationMs,
        actionDurationMs,
        overrunMs,
        frozenTailMs,
        audioFilePath: seg.filePath,
        caption,
      });

      const overTag = overrunMs > 0 ? `overrun=${(overrunMs / 1000).toFixed(1)}s` : `overrun=0.0s`;
      const tailTag = `tail=${(frozenTailMs / 1000).toFixed(1)}s`;
      console.log(
        `  ▸ ${scene.id.padEnd(36)} audio=${(seg.durationMs / 1000).toFixed(1)}s  action=${(actionDurationMs / 1000).toFixed(1)}s  clip=${(clipDurationMs / 1000).toFixed(1)}s  ${overTag}  ${tailTag}`,
      );
    }

    contentEndMs = Date.now() - videoStartEpoch;
  } catch (err) {
    recordError = err;
  }

  const videoHandle = page.video();
  await context.close();
  await browser.close();

  if (!videoHandle) {
    throw recordError ?? new Error("Playwright não gerou ficheiro de vídeo.");
  }

  const tempVideoPath = await videoHandle.path();
  const finalRawPath = path.join(episodeRawDir, `${episode.slug}-raw.webm`);
  renameSync(tempVideoPath, finalRawPath);

  if (recordError) throw recordError;

  if (apiErrors.length > 0 || pageErrors.length > 0) {
    throw new Error(
      `Erros detectados durante a gravação de ${episode.slug}: API=${JSON.stringify(apiErrors)} PAGE=${JSON.stringify(pageErrors)}`,
    );
  }

  const timeline: RecordedTimeline = {
    episode: {
      number: episode.number,
      slug: episode.slug,
      title: episode.title,
      subtitle: episode.subtitle,
      roles: episode.roles,
    },
    rawVideoPath: finalRawPath,
    contentStartMs,
    contentEndMs,
    entries,
    apiErrors,
    pageErrors,
  };

  writeFileSync(path.join(episodeRawDir, "timeline.json"), JSON.stringify(timeline, null, 2), "utf8");
  return timeline;
}
