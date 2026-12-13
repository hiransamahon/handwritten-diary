// Tells the page it is running as the desktop app, so it can draw its own title bar,
// and gives it offline voice typing.
const { contextBridge, ipcRenderer } = require("electron");

window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("desktop");
});

contextBridge.exposeInMainWorld("diaryVoice", {
  warm: () => ipcRenderer.invoke("voice:warm"),
  transcribe: (samples) => ipcRenderer.invoke("voice:transcribe", samples),
});
