// Run before first paint, including on direct links and the startup video.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  function sync() {
    let saved;
    try {
      saved = localStorage.getItem("cozmeet-theme");
    } catch {}
    const dark = saved === "dark" || (saved !== "light" && system.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }
  sync();
  system.addEventListener("change", sync);
  window.addEventListener("storage", sync);
})();
