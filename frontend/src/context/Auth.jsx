import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";
const Context = createContext(null);
export const useAuth = () => useContext(Context);
export function Auth({ children }) {
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(!!localStorage.getItem("session"));
  const [intro, setIntro] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!intro) return;
    // Never block entry if autoplay is denied or the video stalls.
    const fallback = window.setTimeout(() => setIntro(false), 6500);
    return () => window.clearTimeout(fallback);
  }, [intro]);
  const [error, setError] = useState("");
  function logout() {
    localStorage.removeItem("session");
    setUser(null);
    setError("");
  }
  useEffect(() => {
    window.addEventListener("signed-out", logout);
    if (busy)
      api
        .get("/auth/me")
        .then(setUser)
        .catch((e) => {
          if (localStorage.getItem("session")) setError(e.message);
        })
        .finally(() => setBusy(false));
    return () => window.removeEventListener("signed-out", logout);
  }, []);
  async function enter(path, fields) {
    const { user, token } = await api.post("/auth/" + path, fields);
    localStorage.setItem("session", token);
    setBusy(true);
    setUser(user);
    setTimeout(
      () => setBusy(false),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 2130,
    );
  }
  if (intro)
    return (
      <div className="loader" role="status" aria-label="Loading CozMeet">
        <video
          autoPlay
          playsInline
          muted
          src="/loading.mp4"
          onLoadedMetadata={(event) => (event.currentTarget.playbackRate = 2)}
          onEnded={() => setIntro(false)}
          onError={() => setIntro(false)}
        />
        <button className="skip" onClick={() => setIntro(false)}>
          Skip intro
        </button>
      </div>
    );
  if (error)
    return (
      <div className="sky">
        <section className="card">
          {error} <button onClick={() => location.reload()}>Retry</button>{" "}
          <button onClick={logout}>Sign out</button>
        </section>
      </div>
    );
  if (busy)
    return (
      <div className="loader" role="status" aria-label="Loading">
        {matchMedia("(prefers-reduced-motion: reduce)").matches ? (
          "Loading…"
        ) : (
          <video
            autoPlay
            playsInline
            muted
            src="/loading.mp4"
            onLoadedMetadata={(e) => (e.currentTarget.playbackRate = 4)}
          />
        )}
      </div>
    );
  return (
    <Context.Provider value={{ user, enter, logout, setUser }}>
      {children}
    </Context.Provider>
  );
}
