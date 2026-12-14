import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  HARD_MAX_DURATION_SEC,
  INTRO_DURATION_MS,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type RecordedTimeline,
  type TutorialEpisode,
} from "./types";
import { ROOT_DIR, ensureDirs, probeDurationMs } from "./audio-manifest";
import { generateBrandCards, type CardRendererSession } from "./brand-cards";

function formatSrtTime(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const hours = Math.floor(safe / 3_600_000);
  const minutes = Math.floor((safe % 3_600_000) / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const millis = safe % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

function wrapSubtitleLines(text: string, maxCharsPerLine = 42): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxCharsPerLine) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Splits a scene caption into clean 2-line SRT cues distributed proportionally across audioDurationMs. */
function buildSrtContent(timeline: RecordedTimeline, introOffsetMs: number): string {
  const blocks: string[] = [];
  let cueIndex = 1;

  for (const entry of timeline.entries) {
    const wrapped = wrapSubtitleLines(entry.caption, 42);
    const chunks: string[] = [];
    for (let i = 0; i < wrapped.length; i += 2) {
      chunks.push(wrapped.slice(i, i + 2).join("\n"));
    }
    if (chunks.length === 0) continue;

    const totalWeight = chunks.reduce((sum, c) => sum + c.length, 0) || 1;
    let cursorMs = introOffsetMs + entry.audioStartMs;

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]!;
      const share = Math.round((chunk.length / totalWeight) * entry.audioDurationMs);
      const start = cursorMs;
      const end = i === chunks.length - 1 ? introOffsetMs + entry.audioStartMs + entry.audioDurationMs : start + share;
      blocks.push(`${cueIndex}\n${formatSrtTime(start)} --> ${formatSrtTime(Math.max(start + 400, end))}\n${chunk}`);
      cueIndex++;
      cursorMs = end;
    }
  }

  return `${blocks.join("\n\n")}\n`;
}

function formatAssTime(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const hours = Math.floor(safe / 3_600_000);
  const minutes = Math.floor((safe % 3_600_000) / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function buildAssContent(timeline: RecordedTimeline, introOffsetMs: number): string {
  const header = `[Script Info]
Title: ${timeline.episode.title}
ScriptType: v4.00+
PlayResX: ${VIDEO_WIDTH}
PlayResY: ${VIDEO_HEIGHT}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Outfit,46,&H00FFFFFF,&H000000FF,&H0018181B,&H9618181B,0,0,0,0,100,100,0,0,3,2,0,2,80,80,48,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines: string[] = [];
  for (const entry of timeline.entries) {
    const wrapped = wrapSubtitleLines(entry.caption, 42);
    const chunks: string[] = [];
    for (let i = 0; i < wrapped.length; i += 2) {
      chunks.push(wrapped.slice(i, i + 2).join("\\N"));
    }
    if (chunks.length === 0) continue;
    const totalWeight = chunks.reduce((sum, c) => sum + c.length, 0) || 1;
    let cursorMs = introOffsetMs + entry.audioStartMs;
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]!;
      const share = Math.round((chunk.length / totalWeight) * entry.audioDurationMs);
      const start = cursorMs;
      const end = i === chunks.length - 1 ? introOffsetMs + entry.audioStartMs + entry.audioDurationMs : start + share;
      lines.push(`Dialogue: 0,${formatAssTime(start)},${formatAssTime(Math.max(start + 400, end))},Default,,0,0,0,,${chunk}`);
      cursorMs = end;
    }
  }
  return `${header}${lines.join("\n")}\n`;
}

export async function composeEpisode(
  episode: TutorialEpisode,
  timeline: RecordedTimeline,
  opts?: { reuseBody?: boolean; cardSession?: CardRendererSession },
): Promise<{ mp4Path: string; srtPath: string; durationSec: number }> {
  ensureDirs();
  const { introMp4, outroMp4 } = await generateBrandCards(episode, opts?.cardSession);

  const rawDir = path.join(ROOT_DIR, "raw", episode.slug);
  const bodyMp4 = path.join(rawDir, `${episode.slug}-body.mp4`);
  const concatListPath = path.join(rawDir, "concat.txt");
  const outMp4 = path.join(ROOT_DIR, "output", `${episode.slug}.mp4`);
  const outSrt = path.join(ROOT_DIR, "output", `${episode.slug}.srt`);

  if (!(opts?.reuseBody && existsSync(bodyMp4))) {
    const hasPerSceneClips = timeline.entries.every(
      (e) => typeof e.rawClipStartMs === "number" && typeof e.rawClipEndMs === "number" && e.rawClipEndMs > e.rawClipStartMs,
    );

  const lastEntry = timeline.entries[timeline.entries.length - 1];
  const bodyDurationSec = hasPerSceneClips && lastEntry
    ? Math.max(1, lastEntry.endMs / 1000)
    : Math.max(1, (timeline.contentEndMs - timeline.contentStartMs) / 1000);

  const ffmpegArgs: string[] = ["-y"];

  if (hasPerSceneClips) {
    // Full raw WebM input — we slice exact [rawClipStartMs, rawClipEndMs] per scene, completely trimming out `prepare` spinners/logins!
    ffmpegArgs.push("-i", timeline.rawVideoPath);
  } else {
    const trimStartSec = (timeline.contentStartMs / 1000).toFixed(3);
    ffmpegArgs.push("-ss", trimStartSec, "-t", bodyDurationSec.toFixed(3), "-i", timeline.rawVideoPath);
  }

  for (const entry of timeline.entries) {
    ffmpegArgs.push("-i", entry.audioFilePath);
  }

  const filterParts: string[] = [];

  // 1. Video filter graph: per-scene clean trim + concat (zero prepare/spinner bleed, zero cumulative drift!)
  const fadeOutStart = Math.max(0, bodyDurationSec - 0.35).toFixed(2);
  if (hasPerSceneClips) {
    const n = timeline.entries.length;
    const splitLabels = timeline.entries.map((_, idx) => `[s${idx}]`);
    if (n > 1) {
      filterParts.push(`[0:v]split=${n}${splitLabels.join("")}`);
    }
    const vLabels: string[] = [];
    timeline.entries.forEach((entry, idx) => {
      const src = n > 1 ? `[s${idx}]` : `[0:v]`;
      const st = (entry.rawClipStartMs / 1000).toFixed(3);
      const en = (entry.rawClipEndMs / 1000).toFixed(3);
      const lbl = `[v${idx}]`;
      filterParts.push(`${src}trim=start=${st}:end=${en},setpts=PTS-STARTPTS${lbl}`);
      vLabels.push(lbl);
    });
    filterParts.push(
      `${vLabels.join("")}concat=n=${vLabels.length}:v=1:a=0,scale=${VIDEO_WIDTH}:${VIDEO_HEIGHT}:flags=lanczos,fps=${VIDEO_FPS},fade=t=in:st=0:d=0.3,fade=t=out:st=${fadeOutStart}:d=0.35,format=yuv420p[vout]`,
    );
  } else {
    filterParts.push(
      `[0:v]scale=${VIDEO_WIDTH}:${VIDEO_HEIGHT}:flags=lanczos,fps=${VIDEO_FPS},fade=t=in:st=0:d=0.3,fade=t=out:st=${fadeOutStart}:d=0.35,format=yuv420p[vout]`,
    );
  }

  // 2. Audio filter graph: align each MP3 to exact scene start + 150ms, broadcast loudnorm (-16 LUFS)
  const mixLabels: string[] = [];
  filterParts.push(`anullsrc=r=48000:cl=stereo,atrim=0:${bodyDurationSec.toFixed(3)}[bed]`);
  mixLabels.push("[bed]");

  timeline.entries.forEach((entry, idx) => {
    const inputIdx = idx + 1;
    const delayMs = Math.max(0, Math.round(entry.audioStartMs));
    const label = `[a${idx}]`;
    filterParts.push(
      `[${inputIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}${label}`,
    );
    mixLabels.push(label);
  });

  filterParts.push(
    `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`,
  );

  ffmpegArgs.push(
    "-filter_complex", filterParts.join(";"),
    "-map", "[vout]",
    "-map", "[aout]",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "18",
    "-c:a", "aac",
    "-b:a", "192k",
    "-ar", "48000",
    "-ac", "2",
    "-shortest",
    "-movflags", "+faststart",
    bodyMp4,
  );

    execFileSync("ffmpeg", ffmpegArgs, { stdio: "pipe" });
  }

  // Concatenate Intro + Body + Outro cleanly
  const escapeConcat = (p: string) => p.replace(/\\/g, "/").replace(/'/g, "'\\''");
  writeFileSync(
    concatListPath,
    `file '${escapeConcat(introMp4)}'\nfile '${escapeConcat(bodyMp4)}'\nfile '${escapeConcat(outroMp4)}'\n`,
  );

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f", "concat",
      "-safe", "0",
      "-i", concatListPath,
      "-c:v", "libx264",
      "-preset", "medium",
      "-crf", "18",
      "-pix_fmt", "yuv420p",
      "-r", String(VIDEO_FPS),
      "-c:a", "aac",
      "-b:a", "192k",
      "-ar", "48000",
      "-ac", "2",
      "-movflags", "+faststart",
      outMp4,
    ],
    { stdio: "pipe" },
  );

  const srt = buildSrtContent(timeline, INTRO_DURATION_MS);
  writeFileSync(outSrt, srt, "utf8");
  const outAss = path.join(ROOT_DIR, "output", `${episode.slug}.ass`);
  writeFileSync(outAss, buildAssContent(timeline, INTRO_DURATION_MS), "utf8");

  const finalDurationSec = probeDurationMs(outMp4) / 1000;
  if (finalDurationSec > HARD_MAX_DURATION_SEC) {
    throw new Error(
      `FALHA DE QUALIDADE: ${episode.slug}.mp4 tem ${finalDurationSec.toFixed(1)}s (> ${HARD_MAX_DURATION_SEC}s).`,
    );
  }

  return { mp4Path: outMp4, srtPath: outSrt, durationSec: finalDurationSec };
}
