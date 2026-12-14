import type { Page } from "@playwright/test";

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 30;
export const INTRO_DURATION_MS = 3800;
export const OUTRO_DURATION_MS = 3000;
export const SAFE_MAX_DURATION_SEC = 540;
export const HARD_MAX_DURATION_SEC = 600;

export interface VoiceConfig {
  voiceId: string;
  voiceName: string;
  model: "s3-pro" | "s2.1-pro" | "s2.1-pro-free" | "drama-3";
  language: "pt-PT";
}

export interface SceneHelpers {
  page: Page;
  /** Exact TTS audio duration (ms) of the currently recording scene (0 during setup/prepare). */
  audioDurationMs: number;
  /** Smoothly waits until `fraction` (0..1) of the current scene's audio duration has elapsed. */
  pace: (fraction: number) => Promise<void>;
  /** Waits until page loading spinners and "A carregar" overlays disappear. */
  waitPageReady: (timeoutMs?: number) => Promise<void>;
  /** Move cursor smoothly to element center and click with visual ripple. */
  click: (target: string | ReturnType<Page["locator"]>, opts?: { offsetY?: number; timeout?: number }) => Promise<void>;
  /** Move cursor smoothly to element and apply a subtle highlight box. */
  highlight: (target: string | ReturnType<Page["locator"]>, opts?: { durationMs?: number; timeout?: number }) => Promise<void>;
  /** Clear any active highlight box. */
  clearHighlight: () => Promise<void>;
  /** Click input and type text at a natural tutorial reading speed. */
  type: (target: string | ReturnType<Page["locator"]>, text: string, opts?: { clear?: boolean; delayMs?: number }) => Promise<void>;
  /** Smoothly scroll page or container. */
  scrollBy: (deltaY: number) => Promise<void>;
  /** Navigate to app path cleanly and wait for main content to settle. */
  goto: (path: string, settleMs?: number) => Promise<void>;
  /** Switch logged-in account cleanly (clears session cookies and signs in via login form). */
  loginAs: (email: string, showForm?: boolean) => Promise<void>;
  /** Wait helper. */
  wait: (ms: number) => Promise<void>;
}

export interface TutorialScene {
  id: string;
  title: string;
  /** Narração em Português Europeu / terminologia oficial MindSchool (AO45). */
  narration: string;
  /** Optional short subtitle override if narration has audio tags like [pause]. */
  caption?: string;
  /** Extra breathing room after audio ends (default 450ms). */
  padAfterMs?: number;
  /** Minimum visual duration even if audio is shorter (default 0). */
  minVisualMs?: number;
  /**
   * Optional pre-scene preparation (navigation, role login, waiting for data).
   * Trimmed OUT of the final MP4 so narration never starts on spinners or previous pages.
   */
  prepare?: (ctx: SceneHelpers) => Promise<void>;
  /** Playwright demonstration actions performed in sync while narration plays. */
  action: (ctx: SceneHelpers) => Promise<void>;
}

export interface TutorialEpisode {
  /** Two-digit episode number, e.g. "01". */
  number: string;
  /** File slug, e.g. "01-autenticacao-navegacao-dashboards". */
  slug: string;
  /** Module title displayed on the intro card. */
  title: string;
  /** Short subtitle displayed on the intro card. */
  subtitle: string;
  /** Roles demonstrated in this episode (shown as chips on the intro card). */
  roles: string[];
  /** Enables real-time PII privacy blur & visible "DADOS FICTÍCIOS" demo badge (for YouTube compliance). */
  privacyShield?: boolean;
  /** Optional preparation before video timeline begins (trimmed out from final MP4). */
  setup?: (ctx: SceneHelpers) => Promise<void>;
  /** Ordered tutorial scenes. */
  scenes: TutorialScene[];
}

export interface AudioSegmentMeta {
  sceneId: string;
  hash: string;
  text: string;
  caption: string;
  filePath: string;
  durationMs: number;
}

export interface TimelineEntry {
  sceneId: string;
  title: string;
  /** Position in final composed body video (ms, after trimming out prepare blocks). */
  startMs: number;
  endMs: number;
  /** Exact timestamps in raw.webm for clean per-scene slicing. */
  rawClipStartMs: number;
  rawClipEndMs: number;
  /** Audio start in composed body video (ms). */
  audioStartMs: number;
  audioDurationMs: number;
  /** Sync telemetry measured during recording. */
  actionDurationMs: number;
  overrunMs: number;
  frozenTailMs: number;
  audioFilePath: string;
  caption: string;
}

export interface RecordedTimeline {
  episode: {
    number: string;
    slug: string;
    title: string;
    subtitle: string;
    roles: string[];
  };
  rawVideoPath: string;
  contentStartMs: number;
  contentEndMs: number;
  entries: TimelineEntry[];
  apiErrors: string[];
  pageErrors: string[];
}
