import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import { origins } from "./config/index.js";
import auth from "./routes/auth.js";
import multer from "multer";
const app = express();
if (process.env.RENDER === "true") app.set("trust proxy", 1);
app.use(
  helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }),
  cors({
    origin(origin, done) {
      if (!origin || origins.includes(origin)) return done(null, true);
      return done(
        Object.assign(new Error("Origin denied"), {
          status: 403,
          publicMessage: "Origin not allowed.",
        }),
      );
    },
    allowedHeaders: ["Content-Type", "Authorization", "Range"],
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    maxAge: 600,
  }),
  express.json({ limit: "32kb" }),
);
app.get("/health", async (_, res) => {
  res.set("Cache-Control", "no-store");
  try {
    if (mongoose.connection.readyState !== 1) throw Error();
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2500 });
    res.send("OK");
  } catch {
    res.status(503).send("Database unavailable");
  }
});
app.use(
  "/api",
  rateLimit({
    limit: 300,
    windowMs: 60000,
    message: { message: "Please slow down and retry." },
  }),
);
app.use("/api/auth", auth);
import posts from "./routes/posts.js";
app.use("/api/posts", posts);
import users from "./routes/users.js";
app.use("/api/users", users);
app.use((_, res) => res.status(404).json({ message: "Page not found." }));
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return res.status(409).json({
      message: err.keyPattern?.handle
        ? "This username is already taken."
        : "This email is already registered.",
    });
  if (err instanceof multer.MulterError)
    return res
      .status(400)
      .json({ message: "Choose one image up to 5 MB or an MP4 up to 10 MB." });
  if (!err.status) console.error(err.name, err.code);
  res.status(err.status || 500).json({
    message:
      err.publicMessage ||
      (err.status ? "Invalid request." : "Something went wrong. Try again."),
  });
});
export default app;
