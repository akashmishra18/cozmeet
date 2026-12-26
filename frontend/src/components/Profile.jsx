import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  CalendarDays,
  MapPin,
  Link2,
  X,
  Search,
  UserPlus,
  Check,
  Pencil,
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/Auth";
import Avatar, { photoUrl } from "./Avatar";

export function Follow({ id }) {
  const { user, setUser } = useAuth();
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  if (!user)
    return (
      <Link className="primary" to="/login">
        Sign in to follow
      </Link>
    );
  if (user._id === id) return null;
  const following = user.following?.includes(id);
  async function change() {
    setPending(true);
    setError("");
    try {
      const { following: ids } = await api[following ? "delete" : "put"](
        "/users/" + id + "/follow",
      );
      setUser((current) =>
        current ? { ...current, following: ids } : current,
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <button
        className={"follow " + (following ? "outline" : "primary")}
        aria-label={following ? "Unfollow" : "Follow"}
        title={following ? "Unfollow" : "Follow"}
        onClick={change}
        disabled={pending}
      >
        {following ? (
          <>
            <Check />
            Following
          </>
        ) : (
          <>
            <UserPlus />
            Follow
          </>
        )}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
function PhotoInput({ kind, person }) {
  const [preview, setPreview] = useState(""),
    [remove, setRemove] = useState(false);
  const input = useRef();
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const src = remove ? null : preview || photoUrl(person, kind);
  const label = kind === "avatar" ? "profile photo" : "cover photo";
  return (
    <div className="photoEdit row">
      {src ? (
        <img src={src} alt={label + " preview"} />
      ) : kind === "avatar" ? (
        <Avatar person={{ ...person, avatarVersion: null }} />
      ) : (
        <div className="cover" />
      )}
      <input
        type="file"
        name={kind}
        ref={input}
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files[0];
          if (file) {
            setPreview(URL.createObjectURL(file));
            setRemove(false);
          }
        }}
      />
      {remove && <input type="hidden" name={"remove_" + kind} value="1" />}
      <button type="button" onClick={() => input.current.click()}>
        <Camera /> Change {label}
      </button>
      {src && (
        <button
          type="button"
          aria-label={"Remove " + label}
          onClick={() => {
            input.current.value = "";
            setPreview("");
            setRemove(true);
          }}
        >
          <X />
        </button>
      )}
    </div>
  );
}
function Editor({ close }) {
  const { user, setUser } = useAuth();
  const [bio, setBio] = useState(user.bio || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  async function save(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    for (const key of ["cover", "avatar"]) {
      if (!data.get(key).size) data.delete(key);
      else if (data.get(key).size > 5242880)
        return setError("Each photo must be 5 MB or smaller.");
    }
    setBusy(true);
    setError("");
    try {
      const updated = await api.patch("/users/me", data);
      setUser(updated);
      close(true);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      className="editor"
      aria-label="Edit profile"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close(false);
      }}
    >
      <form onSubmit={save}>
        <div className="row">
          <button
            aria-label="Cancel"
            type="button"
            disabled={busy}
            onClick={() => close(false)}
          >
            <X />
          </button>
          <h2>Edit profile</h2>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
        <PhotoInput kind="avatar" person={user} />
        <PhotoInput kind="cover" person={user} />
        <small>JPEG, PNG or WebP · Up to 5 MB each</small>
        <label>
          Display name
          <input
            name="name"
            defaultValue={user.name}
            required
            minLength={2}
            maxLength={60}
          />
        </label>
        <label>
          Username
          <input
            name="handle"
            defaultValue={user.handle}
            placeholder="your_username"
            pattern="[a-zA-Z0-9_]{3,20}"
            maxLength={20}
          />
        </label>
        <label>
          Bio <small>{bio.length}/160</small>
          <textarea
            rows="3"
            name="bio"
            placeholder="Tell people about yourself"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={160}
          />
        </label>
        <label>
          Location
          <input
            name="location"
            defaultValue={user.location}
            maxLength={60}
            placeholder="City or region"
          />
        </label>
        <label>
          Website
          <input
            type="url"
            name="website"
            defaultValue={user.website}
            maxLength={200}
            placeholder="https://"
          />
        </label>
        {error && <p role="alert">{error}</p>}
      </form>
    </dialog>
  );
}
export function People({ id, list }) {
  const { user } = useAuth();
  const membership =
    id && user?._id === id && list === "following"
      ? user.following?.join()
      : null;
  const [query, setQuery] = useState(""),
    [rows, setRows] = useState([]),
    [more, setMore] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const request = useRef(0);
  async function load(before) {
    const current = ++request.current;
    setLoading(true);
    setError("");
    try {
      const result = await api.get(
        id ? "/users/" + id + "/connections" : "/users",
        {
          params: {
            list,
            before,
            q: query.trim().replace(/^@/, "") || undefined,
          },
        },
      );
      if (current === request.current) {
        setRows((old) => (before ? [...old, ...result.people] : result.people));
        setMore(result.more);
      }
    } catch (e) {
      if (current === request.current) setError(e.message);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }
  useEffect(() => {
    setLoading(true);
    setRows([]);
    setMore(false);
    const timer = setTimeout(() => load(), 180);
    return () => {
      clearTimeout(timer);
      request.current++;
    };
  }, [id, list, query, membership]);
  return (
    <section className="card directory">
      <h2>
        {!id ? "Find people" : list === "followers" ? "Followers" : "Following"}
      </h2>
      <label className="row">
        <Search />
        <input
          type="search"
          maxLength={60}
          placeholder="Search by name or username"
          aria-label="Search people"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {rows.map((p) => (
        <div key={p._id} className="row member">
          <Link to={"/profile/" + p._id}>
            <Avatar person={p} />
            <span>
              {p.name}
              {p.handle && <small>@{p.handle}</small>}
              {p.bio && <small>{p.bio}</small>}
            </span>
          </Link>
          <Follow id={p._id} />
        </div>
      ))}
      {error ? (
        <p role="alert">{error}</p>
      ) : loading ? (
        <p>Loading…</p>
      ) : !rows.length ? (
        <p>
          {query
            ? "No matching members."
            : list === "followers"
              ? "No followers yet."
              : "No one followed yet."}
        </p>
      ) : (
        more && (
          <button className="more" onClick={() => load(rows.at(-1)._id)}>
            Load more
          </button>
        )
      )}
    </section>
  );
}
export default function Profile({ id, tab, revision }) {
  const { user } = useAuth();
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(false),
    [saved, setSaved] = useState(false);
  const own = id === user?._id;
  const path = own ? "/profile" : "/profile/" + id;
  useEffect(() => {
    let active = true;
    api
      .get("/users/" + id)
      .then((person) => {
        if (active) {
          setData(person);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id, user, revision]);
  useEffect(() => {
    if (saved) {
      const timer = setTimeout(() => setSaved(false), 2400);
      return () => clearTimeout(timer);
    }
  }, [saved]);
  if (error)
    return (
      <section className="card" role="alert">
        {error}
      </section>
    );
  if (!data) return <section className="card">Loading profile…</section>;
  const cover = photoUrl(data, "cover");
  return (
    <section className="card timeline">
      <div
        className="cover"
        style={cover ? { backgroundImage: "url(" + cover + ")" } : undefined}
      />
      <div className="identity">
        <div className="row">
          <Avatar person={data} />
          {own ? (
            <button className="outline" onClick={() => setEditing(true)}>
              <Pencil />
              Edit profile
            </button>
          ) : (
            <Follow id={id} />
          )}
        </div>
        <h1>{data.name}</h1>
        {data.handle && <p>@{data.handle}</p>}
        {data.bio && <p className="bio">{data.bio}</p>}
        <div className="details">
          {data.location && (
            <span>
              <MapPin />
              {data.location}
            </span>
          )}
          {data.website && (
            <a href={data.website} target="_blank" rel="noopener noreferrer">
              <Link2 />
              {new URL(data.website).hostname}
            </a>
          )}
          <span>
            <CalendarDays />
            Joined{" "}
            {new Date(data.createdAt).toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>
        <div className="row counts">
          {["posts", "following", "followers"].map((k) => (
            <Link key={k} to={path + "?tab=" + k}>
              <b>{data[k]}</b>{" "}
              {data[k] === 1 && k !== "following" ? k.slice(0, -1) : k}
            </Link>
          ))}
        </div>
      </div>
      <div className="segments">
        {["posts", "media", "likes"].map((k) => (
          <Link
            key={k}
            className={tab === k ? "chosen" : ""}
            to={path + "?tab=" + k}
          >
            {k}
          </Link>
        ))}
      </div>
      {editing && (
        <Editor
          close={(success) => {
            setEditing(false);
            setSaved(success);
          }}
        />
      )}
      {saved && (
        <div className="toast" role="status">
          Profile saved
        </div>
      )}
    </section>
  );
}
