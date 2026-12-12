// Tells the page it is running as the desktop app, so it can draw its own title bar.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.classList.add("desktop");
});
