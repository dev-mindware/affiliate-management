import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  INTRO_DURATION_MS,
  OUTRO_DURATION_MS,
  SAFE_MAX_DURATION_SEC,
  type AudioSegmentMeta,
  type TutorialEpisode,
  type VoiceConfig,
} from "./types";

export const ROOT_DIR = path.resolve(process.cwd(), "tutorials");
export const AUDIO_CACHE_DIR = path.join(ROOT_DIR, ".cache", "audio");
export const VOICE_CONFIG_PATH = path.join(ROOT_DIR, "voice-config.json");

export function ensureDirs(): void {
  mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
  mkdirSync(path.join(ROOT_DIR, "raw"), { recursive: true });
  mkdirSync(path.join(ROOT_DIR, "output"), { recursive: true });
  mkdirSync(path.join(ROOT_DIR, ".cache", "cards"), { recursive: true });
  mkdirSync(path.join(ROOT_DIR, ".cache", "qa"), { recursive: true });
}

export function loadVoiceConfig(): VoiceConfig {
  if (!existsSync(VOICE_CONFIG_PATH)) {
    throw new Error(`Configuração de voz não encontrada em ${VOICE_CONFIG_PATH}. Aprove primeiro a voz feminina PT-PT.`);
  }
  return JSON.parse(readFileSync(VOICE_CONFIG_PATH, "utf8")) as VoiceConfig;
}

export function segmentHash(voice: VoiceConfig, text: string): string {
  return createHash("sha256")
    .update(`${voice.voiceId}|${voice.model}|${voice.language}|${text.trim()}`)
    .digest("hex")
    .slice(0, 16);
}

export function audioFilePathFor(voice: VoiceConfig, text: string): string {
  return path.join(AUDIO_CACHE_DIR, `${segmentHash(voice, text)}.mp3`);
}

export function probeDurationMs(mediaPath: string): number {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", mediaPath],
    { encoding: "utf8" },
  ).trim();
  const sec = Number.parseFloat(out);
  if (!Number.isFinite(sec) || sec <= 0) {
    throw new Error(`ffprobe devolveu duração inválida (${out}) para ${mediaPath}`);
  }
  return Math.round(sec * 1000);
}

export function stripAudioTags(text: string): string {
  return text
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/<\/?(?:whisper|stress|emphasis|forceful|fast|soft|slow)>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface PendingSegment {
  sceneId: string;
  hash: string;
  text: string;
  filePath: string;
}

/** Lists all narration segments of an episode that are not yet cached locally as MP3. */
export function findMissingAudio(episode: TutorialEpisode, voice: VoiceConfig): PendingSegment[] {
  ensureDirs();
  const missing: PendingSegment[] = [];
  for (const scene of episode.scenes) {
    const hash = segmentHash(voice, scene.narration);
    const filePath = path.join(AUDIO_CACHE_DIR, `${hash}.mp3`);
    if (!existsSync(filePath)) {
      missing.push({ sceneId: scene.id, hash, text: scene.narration.trim(), filePath });
    }
  }
  return missing;
}

function resolveFishApiKey(): string | undefined {
  if (process.env.FISH_AUDIO_API_KEY) return process.env.FISH_AUDIO_API_KEY;
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", "..", "mindschool-frontend", ".env"),
  ];
  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    const m = readFileSync(envPath, "utf8").match(/^FISH_AUDIO_API_KEY=(.+)$/m);
    if (m?.[1]) return m[1].trim().replace(/^["']|["']$/g, "");
  }
  return undefined;
}

/** Synthesizes any missing narration segments via Fish Audio REST TTS API (s3-pro) with SHA-256 disk caching. */
export async function synthesizeMissingAudio(episode: TutorialEpisode, voice: VoiceConfig): Promise<number> {
  const missing = findMissingAudio(episode, voice);
  if (missing.length === 0) return 0;

  const apiKey = resolveFishApiKey();
  if (!apiKey) {
    throw new Error("FISH_AUDIO_API_KEY não definida no ambiente/.env.");
  }

  let activeModel: string = voice.model;
  let generated = 0;
  for (const seg of missing) {
    console.log(`🎙️  Fish Audio [${voice.voiceName} · ${activeModel}] → ${episode.slug} :: ${seg.sceneId}`);
    const callTts = async (modelName: string) =>
      fetch("https://api.fish.audio/v1/tts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          model: modelName,
        },
        body: JSON.stringify({
          text: seg.text,
          reference_id: voice.voiceId,
          format: "mp3",
          mp3_bitrate: 192,
        }),
      });

    let res = await callTts(activeModel);
    if (res.status === 402 && activeModel !== "s2.1-pro-free") {
      console.warn(`⚠️  Crédito ${activeModel} esgotado (402); a continuar automaticamente com s2.1-pro-free (mesma voz ${voice.voiceName}).`);
      activeModel = "s2.1-pro-free";
      res = await callTts(activeModel);
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Fish Audio TTS falhou (${res.status}) em ${seg.sceneId}: ${errText}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1000) {
      throw new Error(`Áudio suspeitamente curto (${buf.length} bytes) em ${seg.sceneId}`);
    }
    writeFileSync(seg.filePath, buf);
    generated++;
  }

  return generated;
}

/**
 * Resolves all cached audio files for an episode, measures exact duration via ffprobe,
 * and validates the hard pre-flight duration ceiling (<= 285s safe budget, strictly < 300s).
 */
export function resolveEpisodeAudio(episode: TutorialEpisode, voice: VoiceConfig): {
  segments: AudioSegmentMeta[];
  estimatedTotalSec: number;
} {
  ensureDirs();
  const missing = findMissingAudio(episode, voice);
  if (missing.length > 0) {
    throw new Error(
      `Faltam ${missing.length} segmentos de áudio Fish Audio para ${episode.slug}: ${missing.map((m) => m.sceneId).join(", ")}`,
    );
  }

  const segments: AudioSegmentMeta[] = [];
  let totalBodyMs = 0;

  for (const scene of episode.scenes) {
    const hash = segmentHash(voice, scene.narration);
    const filePath = path.join(AUDIO_CACHE_DIR, `${hash}.mp3`);
    const durationMs = probeDurationMs(filePath);
    const padMs = scene.padAfterMs ?? 550;
    const minVisualMs = scene.minVisualMs ?? 0;
    totalBodyMs += Math.max(durationMs + padMs, minVisualMs);
    segments.push({
      sceneId: scene.id,
      hash,
      text: scene.narration.trim(),
      caption: (scene.caption ?? stripAudioTags(scene.narration)).trim(),
      filePath,
      durationMs,
    });
  }

  const estimatedTotalSec = (INTRO_DURATION_MS + totalBodyMs + OUTRO_DURATION_MS) / 1000;
  if (estimatedTotalSec > SAFE_MAX_DURATION_SEC) {
    throw new Error(
      `Episódio ${episode.slug} excede o tecto seguro de ${SAFE_MAX_DURATION_SEC}s (estimado: ${estimatedTotalSec.toFixed(1)}s). Compacte a narração ou divida o episódio.`,
    );
  }

  const manifestPath = path.join(ROOT_DIR, ".cache", `${episode.slug}-audio-manifest.json`);
  writeFileSync(manifestPath, JSON.stringify({ episode: episode.slug, voice, estimatedTotalSec, segments }, null, 2));

  return { segments, estimatedTotalSec };
}
