// Diary desktop app: one window that holds the book.
const { app, BrowserWindow, Menu, shell, session, ipcMain, utilityProcess } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

app.setName("Diary");
app.setAppUserModelId("Diary");

// Only one Diary at a time; opening it again brings the window forward
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

const DESK = "#161513";
const statePath = () => path.join(app.getPath("userData"), "window.json");

function loadState() {
  try { return JSON.parse(fs.readFileSync(statePath(), "utf8")); } catch { return { width: 1320, height: 900 }; }
}

function saveState(win) {
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(statePath(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch {}
}

function editMenu(win, params) {
  const items = [];
  for (const word of params.dictionarySuggestions || []) {
    items.push({ label: word, click: () => win.webContents.replaceMisspelling(word) });
  }
  if (params.misspelledWord) {
    if (!items.length) items.push({ label: "No suggestions", enabled: false });
    items.push({ label: "Add to dictionary", click: () => win.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord) });
    items.push({ type: "separator" });
  }
  const f = params.editFlags;
  if (params.isEditable) {
    items.push(
      { label: "Undo", role: "undo", enabled: f.canUndo },
      { label: "Redo", role: "redo", enabled: f.canRedo },
      { type: "separator" },
      { label: "Cut", role: "cut", enabled: f.canCut },
      { label: "Copy", role: "copy", enabled: f.canCopy },
      { label: "Paste", role: "paste", enabled: f.canPaste },
      { label: "Select all", role: "selectAll" },
    );
  } else if (params.selectionText) {
    items.push({ label: "Copy", role: "copy" });
  }
  if (items.length) Menu.buildFromTemplate(items).popup({ window: win });
}

function createWindow() {
  const s = loadState();
  const win = new BrowserWindow({
    x: s.x, y: s.y,
    width: s.width || 1320,
    height: s.height || 900,
    minWidth: 720,
    minHeight: 600,
    title: "Diary",
    icon: path.join(__dirname, "icon.ico"),
    backgroundColor: DESK,
    show: false,
    titleBarStyle: "hidden",
    titleBarOverlay: { color: DESK, symbolColor: "#c9c2b6", height: 36 },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      spellcheck: true,
    },
  });
  if (s.maximized) win.maximize();

  win.once("ready-to-show", () => win.show());
  win.on("close", () => saveState(win));

  // The diary never navigates away; web links open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (ev, url) => {
    if (!url.startsWith("file:")) ev.preventDefault();
  });
  win.webContents.on("context-menu", (_ev, params) => editMenu(win, params));

  win.loadFile(path.join(__dirname, "index.html"));
  return win;
}

Menu.setApplicationMenu(null);

// ---------- voice typing ----------
// Speech is turned into text by voice-service.mjs in its own background process, with the
// Whisper model read from a local folder. Nothing is sent anywhere.
const modelsDir = () => (app.isPackaged ? path.join(process.resourcesPath, "models") : path.join(__dirname, "models"));
let voice = null;
let voiceSeq = 0;
const voiceWaiting = new Map();

function voiceService() {
  if (voice) return voice;
  voice = utilityProcess.fork(path.join(__dirname, "voice-service.mjs"), [], {
    serviceName: "Diary voice typing",
    env: { ...process.env, DIARY_MODELS: modelsDir() },
  });
  voice.on("message", (msg) => {
    const w = voiceWaiting.get(msg && msg.id);
    if (!w) return;
    voiceWaiting.delete(msg.id);
    if (msg.ok) w.resolve(msg.text || ""); else w.reject(new Error(msg.error || "Voice typing failed"));
  });
  voice.on("exit", () => {
    voice = null;
    for (const w of voiceWaiting.values()) w.reject(new Error("Voice typing stopped"));
    voiceWaiting.clear();
  });
  return voice;
}

function askVoice(type, samples) {
  if (!fs.existsSync(path.join(modelsDir(), "onnx-community"))) {
    return Promise.reject(new Error("The voice typing model is missing. Run npm run fetch-model, then build again."));
  }
  const id = ++voiceSeq;
  return new Promise((resolve, reject) => {
    voiceWaiting.set(id, { resolve, reject });
    voiceService().postMessage({ id, type, samples });
  });
}

ipcMain.handle("voice:warm", () => askVoice("warm"));
ipcMain.handle("voice:transcribe", (_e, samples) => askVoice("transcribe", samples));
app.on("before-quit", () => { if (voice) voice.kill(); });

app.on("second-instance", () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  // Voice notes need the microphone; the camera is never allowed
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, permission, callback, details) => {
    if (permission === "media") {
      const types = details.mediaTypes || [];
      return callback(types.length > 0 && types.every((t) => t === "audio"));
    }
    callback(true);
  });
  createWindow();
});
app.on("window-all-closed", () => app.quit());
