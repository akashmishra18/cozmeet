import { useState, useEffect } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import {
  House,
  Search,
  LogOut,
  Heart,
  Images,
  UserRound,
  MessageCircle,
  Newspaper,
  ArrowRight,
  UsersRound,
} from "lucide-react";
import { useAuth } from "../context/Auth";
import { api } from "../services/api";
import usePosts from "../hooks/usePosts";
import Avatar, { photoUrl } from "../components/Avatar";
import Profile, { People, Follow } from "../components/Profile";
import Composer from "../components/Composer";
import Post, { date } from "../components/Post";
function Sidebar({ info, error }) {
  return (
    <aside className="right">
      <section className="card">
        <h3>
          <MessageCircle /> Activity
        </h3>
        {error ? (
          <p>{error}</p>
        ) : !info ? (
          <p>Loading…</p>
        ) : info.activity.length ? (
          info.activity.map((item, i) => (
            <Link className="row item" key={i} to={"/feed?id=" + item.id}>
              <Avatar person={item.by} />
              <span>
                <b>{item.by.name}</b> commented on {item.author.name}’s post
                <small>{date(item.date)}</small>
              </span>
            </Link>
          ))
        ) : (
          <p>New comments from the community will appear here.</p>
        )}
      </section>
      <section className="card">
        <h3>
          <UsersRound /> Community
        </h3>
        {info?.people.length ? (
          info.people.map((p) => (
            <div className="row suggestion" key={p._id}>
              <Link to={"/profile/" + p._id}>
                <Avatar person={p} />
                <b>{p.name}</b>
              </Link>
              <Follow id={p._id} />
            </div>
          ))
        ) : (
          <p>Find other members here as they join.</p>
        )}
      </section>
    </aside>
  );
}
export default function Feed({ profile = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [info, setInfo] = useState(null),
    [failure, setFailure] = useState(""),
    [revision, refresh] = useState(0),
    [notice, setNotice] = useState("");
  const { memberId } = useParams();
  const id = profile ? memberId || user?._id : null;
  const own = profile && id === user?._id;
  const tab = params.get("tab") || "posts";
  const directory = profile
    ? ["followers", "following"].includes(tab)
    : params.has("people");
  const following = !profile && params.has("following");
  const query = profile
    ? tab === "likes"
      ? "liked=" + id
      : "author=" + id + (tab === "media" ? "&media=1" : "")
    : params.toString();
  const { posts, setPosts, more, loading, error, next } = usePosts(
    directory ? null : query,
    [
      user?.name,
      user?.avatarVersion,
      following ? user?.following?.join() : null,
    ].join(":"),
  );
  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .get("/posts/sidebar")
      .then((data) => {
        if (active) {
          setInfo(data);
          setFailure("");
        }
      })
      .catch((e) => {
        if (active) setFailure(e.message);
      });
    return () => {
      active = false;
    };
  }, [revision, user]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [query, tab]);
  function published(post) {
    setPosts((old) => [post, ...old]);
    setNotice("Post published");
    setTimeout(() => setNotice(""), 2400);
    refresh((n) => n + 1);
  }
  function removed(id) {
    setPosts((old) => old.filter((post) => post._id !== id));
    if (posts.length === 1 && more) next();
    setNotice("Post deleted");
    setTimeout(() => setNotice(""), 2400);
    refresh((n) => n + 1);
  }
  function update(post) {
    const likedBy = profile && tab === "likes" ? id : params.get("liked");
    if (likedBy && !post.likes.includes(likedBy)) {
      setPosts((old) => old.filter((p) => p._id !== post._id));
      if (posts.length === 1 && more) next();
    } else {
      setPosts((old) => old.map((p) => (p._id === post._id ? post : p)));
    }
    refresh((n) => n + 1);
  }
  const tabs = [
    ["/feed", "Home", House, !query],
    ["/feed?media=1", "Media", Images, params.has("media")],
  ];
  if (user)
    tabs.push(
      ["/feed?liked=" + user._id, "Liked", Heart, params.has("liked")],
      ["/profile", "Profile", UserRound, profile],
    );
  const links = tabs.map(([url, title, Icon, active]) => (
    <Link
      key={title}
      className={active ? "active" : ""}
      aria-label={title}
      title={title}
      to={url}
    >
      <Icon />
      {title === "Home" && <span>Home</span>}
    </Link>
  ));
  const heading = following
    ? "Following"
    : profile
      ? tab === "media"
        ? "Media"
        : tab === "likes"
          ? "Liked posts"
          : own
            ? "My posts"
            : "Posts"
      : params.has("q")
        ? "Search results"
        : params.has("id")
          ? "Post"
          : params.has("liked")
            ? "Liked posts"
            : params.has("media")
              ? "Media"
              : params.has("author")
                ? "Member posts"
                : "Recent posts";
  return (
    <>
      <header>
        <div className="bar">
          <Link className="word" to="/feed">
            CozMeet
          </Link>
          <form
            className="row search"
            key={query}
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.currentTarget.elements.namedItem("q").value.trim();
              navigate("/feed" + (q ? "?q=" + encodeURIComponent(q) : ""));
            }}
          >
            <button aria-label="Search">
              <Search />
            </button>
            <input
              type="search"
              name="q"
              maxLength={80}
              aria-label="Search posts"
              defaultValue={params.get("q") || ""}
              placeholder="Search"
            />
          </form>
          <nav>{links}</nav>
          {user ? (
            <div className="row account">
              <Link to="/profile">
                <Avatar person={user} />
                <span>{user.name}</span>
              </Link>
              <button
                title="Sign out"
                aria-label="Sign out"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                <LogOut />
              </button>
            </div>
          ) : (
            <Link className="primary" to="/login">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className={"layout " + (!user ? "guest" : "")}>
        {user && (
          <aside className="left">
            {own ? (
              <section className="card meStats">
                <h3>Your activity</h3>
                {["Posts", "Likes received", "Comments received"].map(
                  (label, i) => (
                    <div key={label} className="row">
                      <span>{label}</span>
                      <b>
                        {info?.stats[["posts", "likes", "comments"][i]] || 0}
                      </b>
                    </div>
                  ),
                )}
                <Link className="row item" to="/feed?people=1">
                  <UsersRound /> Find people
                </Link>
              </section>
            ) : (
              <section className="card profile">
                <div
                  className="cover"
                  style={
                    user.coverVersion
                      ? {
                          backgroundImage:
                            "url(" + photoUrl(user, "cover") + ")",
                        }
                      : undefined
                  }
                />
                <Avatar person={user} />
                <h2>{user.name}</h2>
                {user.handle && <small>@{user.handle}</small>}
                <p className="miniBio">{user.bio}</p>
                <div className="stats">
                  {["posts", "followers", "following"].map((k) => (
                    <Link to={"/profile?tab=" + k} key={k}>
                      {info ? info.stats[k] || 0 : "–"}
                      <small>{k}</small>
                    </Link>
                  ))}
                </div>
                <Link className="primary" to={profile ? "/feed" : "/profile"}>
                  {profile ? "Back to feed" : "My Profile"}
                </Link>
              </section>
            )}
            <section className="card shortcuts">
              <h3>Your shortcuts</h3>
              {tabs.slice(0, 3).map(([url, title, Icon]) => (
                <Link key={title} className="row item" to={url}>
                  <Icon />
                  {title === "Home"
                    ? "All posts"
                    : title === "Liked"
                      ? "Liked posts"
                      : "Media"}
                </Link>
              ))}
            </section>
          </aside>
        )}
        <div className="stream">
          {profile && (
            <Profile key={id} id={id} tab={tab} revision={revision} />
          )}
          {!profile && (
            <div className="segments card">
              <Link className={!query ? "chosen" : ""} to="/feed">
                All posts
              </Link>
              {user && (
                <Link
                  className={following ? "chosen" : ""}
                  to={"/feed?following=" + user._id}
                >
                  Following
                </Link>
              )}
              <Link className={directory ? "chosen" : ""} to="/feed?people=1">
                Find people
              </Link>
            </div>
          )}
          {directory ? (
            <People key={id + tab} id={id} list={profile ? tab : undefined} />
          ) : (
            <>
              {user &&
                (!query || (own && tab === "posts")) &&
                (!loading || posts.length > 0) &&
                (!error || posts.length > 0) && (
                  <Composer user={user} published={published} />
                )}
              {!user && !profile && (
                <section className="card welcome">
                  <h2>Public feed</h2>
                  <Link className="more" to="/signup">
                    Join CozMeet <ArrowRight />
                  </Link>
                </section>
              )}
              <div className="sort">
                <b>{heading}</b>
                <i />
                {query ? <Link to="/feed">All posts</Link> : "Newest first"}
              </div>
              {notice && (
                <div role="status" className="toast">
                  {notice}
                </div>
              )}
              {posts.map((post) => (
                <Post
                  key={post._id}
                  post={post}
                  user={user}
                  update={update}
                  removed={removed}
                />
              ))}
              {loading ? (
                <section className="card empty">Loading posts…</section>
              ) : error ? (
                <section className="card empty" role="alert">
                  {error}
                  <button className="more" onClick={next}>
                    Try again
                  </button>
                </section>
              ) : !posts.length ? (
                <section className="card empty">
                  <Newspaper />
                  <h2>
                    {following
                      ? "No posts from people you follow yet"
                      : query
                        ? "No posts found"
                        : "No posts yet"}
                  </h2>
                  {following ? (
                    <Link className="more" to="/feed?people=1">
                      Find people to follow
                    </Link>
                  ) : query ? (
                    <Link className="more" to="/feed">
                      Return to all posts
                    </Link>
                  ) : (
                    <p>
                      {user
                        ? "Share a thought or photo to start the conversation."
                        : "Be the first to share something."}
                    </p>
                  )}
                </section>
              ) : (
                more && (
                  <button className="card load" onClick={next}>
                    Load more
                  </button>
                )
              )}
            </>
          )}
        </div>
        {user && <Sidebar info={info} error={failure} />}
      </main>
    </>
  );
}
