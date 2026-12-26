import { useState, useRef, useEffect } from "react";
import { ImagePlus, Video, Earth, X } from "lucide-react";
import { api } from "../services/api";
import Avatar from "./Avatar";
export default function Composer({ user, published }) {
  const input = useRef(),
    video = useRef();
  const [text, setText] = useState(""),
    [file, setFile] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );
  function choose(e) {
    const image = e.target.files[0];
    if (!image) return;
    e.target.value = "";
    const isVideo = e.target === video.current;
    if (isVideo && (image.type !== "video/mp4" || image.size > 10485760))
      return setError("Choose an H.264 MP4 up to 10 MB.");
    if (
      !isVideo &&
      (!["image/jpeg", "image/png", "image/webp"].includes(image.type) ||
        image.size > 5242880)
    )
      return setError("Select a JPEG, PNG or WebP up to 5 MB.");
    setFile({ media: image, isVideo, url: URL.createObjectURL(image) });
    setError("");
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || (!text.trim() && !file)) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("text", text);
    if (file) form.set(file.isVideo ? "video" : "image", file.media);
    try {
      const post = await api.post("/posts", form);
      setText("");
      setFile(null);
      published(post);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card composer" onSubmit={submit}>
      <div className="row">
        <Avatar person={user} />
        <textarea
          aria-label="Post text"
          disabled={busy}
          placeholder="What’s happening?"
          value={text}
          rows={text.length ? 3 : 1}
          maxLength={3000}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {text.length > 0 && (
        <small className="counter">{text.length} / 3000</small>
      )}
      {file && (
        <div className="preview">
          {file.isVideo ? (
            <video
              controls
              playsInline
              src={file.url}
              aria-label="Video preview"
            />
          ) : (
            <img src={file.url} alt="Upload preview" />
          )}
          <button
            type="button"
            disabled={busy}
            aria-label="Remove attachment"
            onClick={() => setFile(null)}
          >
            <X />
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row controls">
        <input
          hidden
          type="file"
          accept="image/png,image/jpeg,image/webp"
          ref={input}
          onChange={choose}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current.click()}
        >
          <ImagePlus /> Image
        </button>
        <input
          hidden
          type="file"
          accept="video/mp4"
          ref={video}
          onChange={choose}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => video.current.click()}
        >
          <Video /> Video
        </button>
        <span className="row">
          <Earth /> Public
        </span>
        <button className="primary" disabled={busy || (!text.trim() && !file)}>
          {busy ? "Publishing…" : "Post"}
        </button>
      </div>
    </form>
  );
}
