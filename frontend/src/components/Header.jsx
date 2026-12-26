import ThemeToggle from "./ThemeToggle";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogOut, Search, ArrowUpRight } from "lucide-react";
import { useAuth } from "../context/Auth";
import Avatar from "./Avatar";

export default function Header({ tabs }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  function search(event) {
    event.preventDefault();
    const q = event.currentTarget.elements.namedItem("q").value.trim();
    navigate("/feed" + (q ? "?q=" + encodeURIComponent(q) : ""));
  }
  return (
    <header className={"masthead" + (tabs ? "" : " skyHeader")}>
      <div className="bar">
        <Link className="word" to={tabs ? "/feed" : "/"}>
          <img src="/mark.svg?v=2" alt="" />
          CozMeet
        </Link>
        {!tabs ? (
          <div className="row headerActions">
            <ThemeToggle />
            <Link className="browse" to="/feed">
              Browse <span>public posts</span> <ArrowUpRight />
            </Link>
          </div>
        ) : (
          <>
            <form
              className="row search"
              key={params.toString()}
              onSubmit={search}
              role="search"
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
            <nav aria-label="Main navigation">
              {tabs.map(([url, title, Icon, active]) => (
                <Link
                  key={title}
                  to={url}
                  className={active ? "active" : ""}
                  aria-label={title}
                  aria-current={active ? "page" : undefined}
                  title={title}
                >
                  <Icon />
                  <span>{title}</span>
                </Link>
              ))}
            </nav>
            <div className="row headerActions">
              <ThemeToggle />
              {user ? (
                <div className="row account">
                  <Link to="/profile" aria-label={"My profile, " + user.name}>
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
          </>
        )}
      </div>
    </header>
  );
}
