import app from "./app.js";
import mongoose from "mongoose";
import { MONGODB_URI, PORT, production } from "./config/index.js";
import User from "./models/User.js";
import Post from "./models/Post.js";
try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([User.init(), Post.init()]);
  const server = app.listen(
    Number(PORT),
    production ? "0.0.0.0" : "127.0.0.1",
    () => console.log("CozMeet API on port " + PORT),
  );
  process.once("SIGTERM", () =>
    server.close(async () => {
      await mongoose.disconnect();
    }),
  );
} catch (error) {
  console.error(
    "Check MongoDB settings, network access and indexes.",
    error.name,
  );
  process.exit(1);
}
