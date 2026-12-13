// Voice typing: turns a short phrase of recorded speech into text, entirely on this computer.
// Diary runs this file in its own background process (Electron's utilityProcess), so the window
// never waits on it. It reads the model from a local folder and never downloads anything.
import path from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import { MODEL, DTYPE } from "./voice-model.mjs";

export function configure(modelsDir) {
  env.allowRemoteModels = false; // never reach the network
  env.allowLocalModels = true;
  env.localModelPath = modelsDir.endsWith(path.sep) ? modelsDir : modelsDir + path.sep;
  env.useFSCache = false;
}

let asr = null;
export function load() {
  if (!asr) asr = pipeline("automatic-speech-recognition", MODEL, { dtype: DTYPE, device: "cpu" });
  return asr;
}

// Whisper sometimes writes sound tags ("[BLANK_AUDIO]", "(wind blowing)") or a stray
// "Thank you." on near-silence: keep only real words.
export function clean(text) {
  const t = String(text || "")
    .replace(/\[[^\]]*\]|\([^)]*\)|\*[^*]*\*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^(thank you|thanks for watching|you)[.!]?$/i.test(t)) return "";
  return t;
}

// samples: Float32Array of mono audio at 16 kHz
export async function transcribe(samples) {
  const asrPipe = await load();
  const out = await asrPipe(samples);
  return clean(out && out.text);
}

// Running inside Diary: answer messages from the main process.
if (process.parentPort) {
  configure(process.env.DIARY_MODELS);
  process.parentPort.on("message", async ({ data }) => {
    const { id, type, samples } = data || {};
    try {
      if (type === "warm") { await load(); process.parentPort.postMessage({ id, ok: true }); return; }
      const text = await transcribe(samples instanceof Float32Array ? samples : new Float32Array(samples));
      process.parentPort.postMessage({ id, ok: true, text });
    } catch (err) {
      process.parentPort.postMessage({ id, ok: false, error: String((err && err.message) || err) });
    }
  });
}
