import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Heart, MessageCircle, Send, Link2, Check, Trash2 } from "lucide-react";
import { api, baseURL } from "../services/api";
import Avatar from "./Avatar";
export function date(value) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
export default function Post({ post, user, update, removed }) {
  const {
    user: author,
    _id,
    text,
    hasImage,
    likes,
    comments,
    createdAt,
  } = post;
  const path = "/posts/" + _id;
  const liked = likes.includes(user?._id);
  const input = useRef();
  const [error, setError] = useState(""),
    [copied, setCopied] = useState(false),
    [busy, setBusy] = useState(""),
    [draft, setDraft] = useState(""),
    [all, setAll] = useState(false);
  async function action(type) {
    if (busy) return;
    setBusy(type);
    setError("");
    try {
      if (type === "like") {
        const result = await api.post(path + "/like");
        update({ ...post, likes: result.likes });
      } else {
        const result = await api.post(path + "/comments", { text: draft });
        setDraft("");
        setAll(true);
        update({ ...post, comments: result });
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  async function remove() {
    if (
      busy ||
      !window.confirm(
        "Delete this post and all its comments? This cannot be undone.",
      )
    )
      return;
    setBusy("delete");
    try {
      await api.delete(path);
      removed(_id);
    } catch (error) {
      setError(error.message);
      setBusy("");
    }
  }
  async function copy() {
    const link = location.origin + "/feed?id=" + _id;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Copy this link: " + link);
    }
  }
  return (
    <article className="card">
      <div className="row">
        <Link to={"/profile/" + author._id} aria-label={"View " + author.name}>
          <Avatar person={author} />
        </Link>
        <div>
          <Link className="name" to={"/profile/" + author._id}>
            {author.name}
          </Link>
          <small>{date(createdAt)}</small>
        </div>
        {user?._id === author._id && (
          <button
            className="delete"
            aria-label="Delete post"
            title="Delete post"
            disabled={!!busy}
            onClick={remove}
          >
            <Trash2 />
          </button>
        )}
      </div>
      {text && <p className="content">{text}</p>}
      {hasImage && (
        <a href={baseURL + path + "/image"} target="_blank" rel="noreferrer">
          <img
            className="photo"
            loading="lazy"
            alt={"Photo by " + author.name}
            src={baseURL + path + "/image"}
          />
        </a>
      )}
      {post.hasVideo && (
        <video
          className="clip"
          controls
          playsInline
          preload="metadata"
          aria-label={"Video by " + author.name}
          src={baseURL + path + "/video#t=0.1"}
        />
      )}
      <div className="row reactions">
        {user ? (
          <button
            disabled={!!busy}
            aria-label={liked ? "Unlike" : "Like"}
            aria-pressed={liked}
            onClick={() => action("like")}
          >
            <Heart fill={liked ? "currentColor" : "none"} />
            {likes.length}
          </button>
        ) : (
          <Link to="/login">
            <Heart />
            {likes.length}
          </Link>
        )}
        <button
          aria-label="Comments"
          onClick={() => {
            setAll(true);
            input.current?.focus();
          }}
        >
          <MessageCircle />
          {comments.length}
        </button>
        <button onClick={copy} aria-label="Copy post link">
          {copied ? (
            <>
              <Check /> Copied
            </>
          ) : (
            <Link2 />
          )}
        </button>
      </div>
      {comments.length > 2 && (
        <button className="more" onClick={() => setAll(!all)}>
          {all
            ? "Show fewer comments"
            : "View all " + comments.length + " comments"}
        </button>
      )}
      {comments.slice(all ? 0 : -2).map((c) => (
        <div key={c._id} className="row comment">
          <Avatar person={c.user} />
          <div>
            <Link to={"/profile/" + c.user._id}>
              <strong>{c.user.name}</strong>
            </Link>{" "}
            {c.text}
          </div>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      {user ? (
        <form
          className="row reply"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) action("comment");
          }}
        >
          <Avatar person={user} />
          <label className="row">
            <input
              ref={input}
              placeholder="Write your comment…"
              aria-label="Comment"
              maxLength={500}
              disabled={busy === "comment"}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              disabled={!!busy || !draft.trim()}
              aria-label="Send comment"
            >
              <Send />
            </button>
          </label>
        </form>
      ) : (
        <Link className="more" to="/login">
          Sign in to join the conversation
        </Link>
      )}
    </article>
  );
}
