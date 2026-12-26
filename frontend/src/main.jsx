import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "@fontsource-variable/inter";
import "./style.css";
import "./motion.css";
import "./profile.css";
import "./surface.css";
import "./theme.css";
import { Auth, useAuth } from "./context/Auth";
import Entry, { Lost } from "./pages/Entry";
import Feed from "./pages/Feed";
function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={user ? "/feed" : "/login"} replace />}
      />
      <Route path="/login" element={<Entry key="login" />} />
      <Route path="/signup" element={<Entry key="signup" signup />} />
      <Route path="/feed" element={<Feed key={user?._id || "public"} />} />
      <Route
        path="/profile"
        element={
          user ? (
            <Feed key="profile" profile />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="/profile/:memberId" element={<Feed profile />} />
      <Route path="*" element={<Lost />} />
    </Routes>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Auth>
      <App />
    </Auth>
  </BrowserRouter>,
);
