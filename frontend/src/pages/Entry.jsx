import { Link, Navigate } from "react-router-dom";
import {
  LogIn,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  UserRound,
  UserPlus,
  ArrowLeftCircle,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/Auth";
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/mark.svg" alt="" />
      CozMeet
    </Link>
  );
}
function Sky({ children }) {
  return (
    <main className="sky">
      <Brand />
      {children}
    </main>
  );
}
export function Lost() {
  return (
    <Sky>
      <section className="lost">
        <div>
          404
          <img alt="Confused blue monster" src="/lost.png" />
        </div>
        <h1>Oops, I think we’re lost</h1>
        <p>Let’s get you back somewhere familiar.</p>
        <Link className="card" to="/">
          <ArrowLeftCircle size={16} /> Back to home
        </Link>
      </section>
    </Sky>
  );
}
export default function Entry({ signup = false }) {
  const { user, enter } = useAuth();
  const [show, setShow] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  if (user) return <Navigate to="/feed" replace />;
  async function submit(e) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      await enter(
        signup ? "register" : "login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
    } catch (e) {
      setError(e.message);
      setPending(false);
    }
  }
  return (
    <Sky>
      <div className="orbits" />
      <form className="entry" onSubmit={submit}>
        <span className="tile">{signup ? <UserPlus /> : <LogIn />}</span>
        <h1>{signup ? "Create your account" : "Sign in with email"}</h1>
        <p>
          {signup
            ? "Join CozMeet to share posts and photos."
            : "Catch up with your community on CozMeet."}
        </p>
        {signup && (
          <label>
            <UserRound />
            <input
              name="name"
              aria-label="Name"
              placeholder="Full name"
              autoComplete="name"
              required
              minLength="2"
              maxLength="60"
            />
          </label>
        )}
        <label>
          <Mail />
          <input
            name="email"
            aria-label="Email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
            maxLength="254"
          />
        </label>
        <label>
          <LockKeyhole />
          <input
            name="password"
            aria-label="Password"
            type={show ? "text" : "password"}
            placeholder={signup ? "Password (8+ characters)" : "Password"}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength="8"
            required
          />
          <button
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => setShow(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="dark" disabled={pending}>
          {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
        <div className="divider">
          {signup ? "Already have an account?" : "New to CozMeet?"}
        </div>
        <Link className="secondary" to={signup ? "/login" : "/signup"}>
          {signup ? "Sign in" : "Create account"}
        </Link>
        <Link className="browse" to="/feed">
          Browse public posts
        </Link>
      </form>
    </Sky>
  );
}
