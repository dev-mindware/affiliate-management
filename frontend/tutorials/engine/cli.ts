import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { findMissingAudio, loadVoiceConfig, resolveEpisodeAudio, ROOT_DIR, synthesizeMissingAudio } from "./audio-manifest";
import { composeEpisode } from "./composer";
import { verifyVideo } from "./qa-verify";
import { recordEpisode } from "./recorder";
import type { RecordedTimeline, TutorialEpisode } from "./types";

async function loadEpisode(scriptPath: string): Promise<TutorialEpisode> {
  const abs = path.resolve(process.cwd(), scriptPath);
  const mod = (await import(pathToFileURL(abs).href)) as { default?: TutorialEpisode; episode?: TutorialEpisode };
  const ep = mod.episode ?? mod.default;
  if (!ep) throw new Error(`O ficheiro ${scriptPath} deve exportar 'episode' ou default.`);
  return ep;
}

async function main() {
  const [cmd, scriptPath] = process.argv.slice(2);
  if (!cmd || !scriptPath) {
    console.error("Uso: tsx tutorials/engine/cli.ts <pending-audio|record|compose|build|qa> <script.ts>");
    process.exit(1);
  }

  const episode = await loadEpisode(scriptPath);

  if (cmd === "pending-audio") {
    const voice = loadVoiceConfig();
    const missing = findMissingAudio(episode, voice);
    console.log(JSON.stringify({ slug: episode.slug, totalScenes: episode.scenes.length, missingCount: missing.length, missing }, null, 2));
    return;
  }

  if (cmd === "record") {
    const voice = loadVoiceConfig();
    const { segments, estimatedTotalSec } = resolveEpisodeAudio(episode, voice);
    console.log(`🎬 A gravar ${episode.slug} (estimativa: ${estimatedTotalSec.toFixed(1)}s)...`);
    const timeline = await recordEpisode(episode, segments);
    console.log(`✅ Gravação concluída: ${timeline.rawVideoPath} (${timeline.entries.length} cenas)`);
    return;
  }

  if (cmd === "compose") {
    const timelinePath = path.join(ROOT_DIR, "raw", episode.slug, "timeline.json");
    const timeline = JSON.parse(readFileSync(timelinePath, "utf8")) as RecordedTimeline;
    const result = await composeEpisode(episode, timeline);
    const qa = verifyVideo(result.mp4Path);
    console.log(JSON.stringify({ result, qa }, null, 2));
    if (!qa.passed) process.exit(1);
    return;
  }

  if (cmd === "build") {
    const voice = loadVoiceConfig();
    const synthCount = await synthesizeMissingAudio(episode, voice);
    if (synthCount > 0) console.log(`✅ ${synthCount} segmentos sintetizados via Fish Audio (${voice.voiceName}).`);
    const { segments, estimatedTotalSec } = resolveEpisodeAudio(episode, voice);
    console.log(`🎬 [1/3] A gravar ${episode.slug} (estimativa: ${estimatedTotalSec.toFixed(1)}s)...`);
    const timeline = await recordEpisode(episode, segments);
    console.log(`🎞️ [2/3] A compor MP4 1080p + SRT...`);
    const result = await composeEpisode(episode, timeline);
    console.log(`🔍 [3/3] A validar QA (ffprobe + volumedetect + SRT)...`);
    const qa = verifyVideo(result.mp4Path);
    console.log(JSON.stringify({ result, qa }, null, 2));
    if (!qa.passed) process.exit(1);
    return;
  }

  if (cmd === "qa") {
    const mp4Path = path.join(ROOT_DIR, "output", `${episode.slug}.mp4`);
    const qa = verifyVideo(mp4Path);
    console.log(JSON.stringify(qa, null, 2));
    if (!qa.passed) process.exit(1);
    return;
  }

  throw new Error(`Comando desconhecido: ${cmd}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
