// Downloads the speech model for voice typing into ./models, once.
// Diary itself never downloads anything: at run time it only reads this folder.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";
import { MODEL, DTYPE } from "../voice-model.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
env.cacheDir = path.join(root, "models");
env.allowLocalModels = false;

console.log(`Downloading ${MODEL} (${DTYPE}) into models/ …`);
await pipeline("automatic-speech-recognition", MODEL, { dtype: DTYPE, device: "cpu" });
console.log("Done.");
