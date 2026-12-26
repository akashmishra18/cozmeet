import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const root = document.documentElement;
function subscribe(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
function isDark() {
  return root.dataset.theme === "dark";
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark);
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  function toggle(event) {
    const next = dark ? "light" : "dark";
    function apply() {
      root.dataset.theme = next;
      try {
        localStorage.setItem("cozmeet-theme", next);
      } catch {
        // Session-only switching is still available when storage is blocked.
      }
    }
    if (
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      apply();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2,
      y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    root.style.setProperty("--reveal-origin", x + "px " + y + "px");
    root.style.setProperty("--reveal-radius", Math.ceil(radius) + "px");
    document.startViewTransition(apply);
  }
  return (
    <button
      type="button"
      className="themeToggle"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      {dark ? <Sun key="sun" /> : <Moon key="moon" />}
    </button>
  );
}
