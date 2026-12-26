import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const build = command === "build";
  const value = (env.VITE_API_URL || (build ? "" : "http://127.0.0.1:5058/api"))
    .trim()
    .replace(/\/$/, "");

  let url;
  try {
    url = new URL(value);
  } catch {}
  if (
    !url ||
    value !== url.origin + "/api" ||
    !["http:", "https:"].includes(url.protocol) ||
    (build &&
      (url.protocol !== "https:" ||
        /^(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(url.hostname)))
  )
    throw Error(
      "VITE_API_URL must be the API origin plus /api. Builds require an HTTPS backend URL, e.g. https://your-service.onrender.com/api.",
    );
  return {
    plugins: [react()],
    define: { __COZMEET_API__: JSON.stringify(value) },
  };
});
