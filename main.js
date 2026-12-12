// Diary desktop app: one window that holds the book.
const { app, BrowserWindow, Menu, shell, session } = require("electron");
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
