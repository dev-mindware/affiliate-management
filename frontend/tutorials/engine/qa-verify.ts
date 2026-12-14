import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { HARD_MAX_DURATION_SEC, VIDEO_HEIGHT, VIDEO_WIDTH, type RecordedTimeline } from "./types";
import { ROOT_DIR, ensureDirs } from "./audio-manifest";

interface ProbeStream {
  codec_type: string;
  codec_name: string;
  width?: number;
  height?: number;
  sample_rate?: string;
  channels?: number;
}

interface ProbeResult {
  streams: ProbeStream[];
  format: {
    duration: string;
    size: string;
  };
}

export interface QaReportItem {
  slug: string;
  mp4Path: string;
  srtPath: string;
  durationSec: number;
  sizeMb: number;
  resolution: string;
  videoCodec: string;
  audioCodec: string;
  meanVolumeDb: number | null;
  srtCueCount: number;
  maxOverrunSec: number | null;
  maxFrozenTailSec: number | null;
  passed: boolean;
  issues: string[];
  thumbnails: string[];
}

function detectMeanVolumeDb(mp4Path: string): number | null {
  const res = spawnSync("ffmpeg", ["-i", mp4Path, "-af", "volumedetect", "-f", "null", "-"], {
    encoding: "utf8",
  });
  const stderr = res.stderr ?? "";
  const m = stderr.match(/mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB/);
  return m ? Number.parseFloat(m[1]!) : null;
}

export function verifyVideo(mp4Path: string): QaReportItem {
  ensureDirs();
  const slug = path.basename(mp4Path, ".mp4");
  const srtPath = path.join(path.dirname(mp4Path), `${slug}.srt`);
  const assPath = path.join(path.dirname(mp4Path), `${slug}.ass`);
  const timelinePath = path.join(ROOT_DIR, "raw", slug, "timeline.json");
  const qaDir = path.join(ROOT_DIR, ".cache", "qa");
  const issues: string[] = [];

  const raw = execFileSync(
    "ffprobe",
    ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", mp4Path],
    { encoding: "utf8" },
  );
  const probe = JSON.parse(raw) as ProbeResult;
  const vStream = probe.streams.find((s) => s.codec_type === "video");
  const aStream = probe.streams.find((s) => s.codec_type === "audio");
  const durationSec = Number.parseFloat(probe.format.duration);
  const sizeMb = Number((statSync(mp4Path).size / (1024 * 1024)).toFixed(2));

  if (!vStream) issues.push("Sem stream de vídeo");
  if (!aStream) issues.push("Sem stream de áudio");
  if (vStream && (vStream.width !== VIDEO_WIDTH || vStream.height !== VIDEO_HEIGHT)) {
    issues.push(`Resolução inesperada: ${vStream.width}x${vStream.height} (esperado ${VIDEO_WIDTH}x${VIDEO_HEIGHT})`);
  }
  if (vStream && vStream.codec_name !== "h264") {
    issues.push(`Codec de vídeo inesperado: ${vStream.codec_name}`);
  }
  if (aStream && aStream.codec_name !== "aac") {
    issues.push(`Codec de áudio inesperado: ${aStream.codec_name}`);
  }
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    issues.push("Duração inválida");
  } else if (durationSec < 45) {
    issues.push(`Duração ${durationSec.toFixed(1)}s demasiado curta (<45s) — possível falha durante a gravação`);
  } else if (durationSec > HARD_MAX_DURATION_SEC) {
    issues.push(`Duração ${durationSec.toFixed(1)}s excede o máximo de ${HARD_MAX_DURATION_SEC}s`);
  }

  const meanVolumeDb = detectMeanVolumeDb(mp4Path);
  if (meanVolumeDb !== null && meanVolumeDb < -50) {
    issues.push(`Áudio aparentemente silencioso (${meanVolumeDb} dB)`);
  }

  let srtCueCount = 0;
  if (!existsSync(srtPath)) {
    issues.push("Ficheiro .srt ausente");
  } else {
    const srtContent = readFileSync(srtPath, "utf8");
    const matches = srtContent.match(/\d{2}:\d{2}:\d{2},\d{3}\s*-->\s*\d{2}:\d{2}:\d{2},\d{3}/g);
    srtCueCount = matches?.length ?? 0;
    if (srtCueCount === 0) issues.push("Ficheiro .srt sem cues válidos");
  }

  if (!existsSync(assPath)) {
    issues.push("Ficheiro .ass (Gilroy) ausente");
  }

  // Strict A/V Sync telemetry verification from timeline.json
  let maxOverrunSec: number | null = null;
  let maxFrozenTailSec: number | null = null;
  if (existsSync(timelinePath)) {
    const tl = JSON.parse(readFileSync(timelinePath, "utf8")) as RecordedTimeline;
    if (tl.apiErrors?.length) issues.push(`Erros API 5xx: ${tl.apiErrors.length}`);
    if (tl.pageErrors?.length) issues.push(`Erros de página JS: ${tl.pageErrors.length}`);

    let maxOv = 0;
    let maxFr = 0;
    for (const e of tl.entries) {
      if (typeof e.overrunMs === "number") {
        if (e.overrunMs > maxOv) maxOv = e.overrunMs;
        if (e.overrunMs > 3000) {
          issues.push(`Sync overrun em ${e.sceneId}: +${(e.overrunMs / 1000).toFixed(1)}s de silêncio após áudio`);
        }
      }
      if (typeof e.frozenTailMs === "number") {
        if (e.frozenTailMs > maxFr) maxFr = e.frozenTailMs;
        if (e.frozenTailMs > 7500) {
          issues.push(`Ecrã parado em ${e.sceneId}: ${(e.frozenTailMs / 1000).toFixed(1)}s sem movimento após acção`);
        }
      }
    }
    maxOverrunSec = Number((maxOv / 1000).toFixed(2));
    maxFrozenTailSec = Number((maxFr / 1000).toFixed(2));
  }

  // Extract 3 QA thumbnails (intro, middle, outro)
  const thumbnails: string[] = [];
  if (Number.isFinite(durationSec) && durationSec > 5) {
    const stamps = [
      { label: "intro", sec: 1.5 },
      { label: "mid", sec: durationSec * 0.5 },
      { label: "outro", sec: Math.max(1, durationSec - 1.2) },
    ];
    for (const st of stamps) {
      const thumb = path.join(qaDir, `${slug}-${st.label}.jpg`);
      execFileSync(
        "ffmpeg",
        ["-y", "-ss", st.sec.toFixed(2), "-i", mp4Path, "-vframes", "1", "-q:v", "3", thumb],
        { stdio: "pipe" },
      );
      thumbnails.push(thumb);
    }
  }

  return {
    slug,
    mp4Path,
    srtPath,
    durationSec: Number(durationSec.toFixed(2)),
    sizeMb,
    resolution: vStream ? `${vStream.width}x${vStream.height}` : "none",
    videoCodec: vStream?.codec_name ?? "none",
    audioCodec: aStream?.codec_name ?? "none",
    meanVolumeDb,
    srtCueCount,
    maxOverrunSec,
    maxFrozenTailSec,
    passed: issues.length === 0,
    issues,
    thumbnails,
  };
}

if (require.main === module) {
  const outDir = path.join(ROOT_DIR, "output");
  const files = existsSync(outDir)
    ? readdirSync(outDir)
        .filter((f) => f.endsWith(".mp4"))
        .sort()
        .map((f) => path.join(outDir, f))
    : [];

  if (files.length === 0) {
    console.log("Nenhum ficheiro .mp4 encontrado em tutorials/output.");
    process.exit(0);
  }

  const reports = files.map(verifyVideo);
  console.log(JSON.stringify(reports, null, 2));
  const failed = reports.filter((r) => !r.passed);
  if (failed.length > 0) {
    console.error(`QA falhou em ${failed.length} vídeo(s).`);
    process.exit(1);
  }
}
