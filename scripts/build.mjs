// Packages Diary for Windows (x64) into dist/Diary-win32-x64.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { packager } from "@electron/packager";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

if (!fs.existsSync(path.join(root, "models", "onnx-community"))) {
  console.error("The voice typing model is missing. Run: npm run fetch-model");
  process.exit(1);
}

const paths = await packager({
  dir: root,
  name: "Diary",
  platform: "win32",
  arch: "x64",
  out: path.join(root, "dist"),
  overwrite: true,
  icon: path.join(root, "icon.ico"),
  appVersion: pkg.version,
  win32metadata: { ProductName: "Diary", FileDescription: "Diary", CompanyName: "Diary" },
  // the speech engine's native files must sit outside the archive for Windows to load them
  asar: { unpack: "**/*.{node,dll}" },
  // the voice typing model ships beside the app, in resources/models
  extraResource: [path.join(root, "models")],
  ignore: [
    /^\/(dist|models|scripts|docs)(\/|$)/,
    /^\/(install|make-icon)\.ps1$/,
    // only Windows x64 builds of the speech engine
    /\/onnxruntime-node\/bin\/napi-v\d+\/(darwin|linux)(\/|$)/,
    /\/onnxruntime-node\/bin\/napi-v\d+\/win32\/arm64(\/|$)/,
    // Transformers.js carries its own copy of the web runtime; the package itself is unused here
    /\/node_modules\/onnxruntime-web(\/|$)/,
  ],
});
console.log("Wrote", paths.join(", "));
