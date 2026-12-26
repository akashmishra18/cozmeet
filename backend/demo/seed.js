import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import Post from "../models/Post.js";
import { encode } from "../utils/image.js";
import { validateVideo } from "../utils/video.js";
const email = "frank.demo@example.com";
const password = randomBytes(15).toString("base64url");
const samples = [
  [
    "1470071459604-3b5ec3a7fe05.jpg",
    "The best part of a sunrise hike is the ten minutes when the mist starts lifting and you finally see the trail ahead. #Hiking",
    "That little strip of sunlight on the ridge is my favorite part.",
  ],
  [
    "1519608487953-e999c86e7455.jpg",
    "A quiet street, two neon signs and a whole palette of blues and purples. Saving this one for my next design project. #StreetPhotography",
    "I’d use that pink for the buttons.",
  ],
  [
    null,
    "A tiny weekend challenge for anyone with a camera or a phone. Take three pictures of the same place at different times of day. Which one tells the best story?",
    "I’m trying this at the railway station tomorrow.",
  ],
  [
    "1495474472287-4d71bcdd2085.jpg",
    "Two flat whites and a black coffee. Our Sunday coffee rule is simple. Phones stay in the bag until the cups are empty. ☕",
    "That’s a rule I could get behind.",
  ],
  [
    "flower.mp4",
    "Five seconds in the garden. Watch the petals open one by one in this little time-lapse. 🌺",
    "The way the petals unfold is so satisfying.",
  ],
  [
    "1470770841072-f978cf4d019e.jpg",
    "A little cabin on the water, mountains in every direction and no plans until lunch. Would you take the boat out or head for the trail? #SlowTravel",
    "Boat first, then the trail after lunch.",
  ],
];
const rows = await Promise.all(
  samples.map(async ([file, text, comment]) => {
    const media = {};
    if (file) {
      const buffer = readFileSync(new URL(file, import.meta.url));
      if (file.endsWith("mp4"))
        media.video = validateVideo({ buffer, mimetype: "video/mp4" });
      else media.image = await encode({ buffer, mimetype: "image/jpeg" });
    }
    return { text, comment, ...media };
  }),
);
await mongoose.connect("mongodb://127.0.0.1:27187/cozmeet");
try {
  await User.init();
  const names = ["Frank", "Maya Rao", "Leo Park", "Aisha Khan", "Sam Cole"];
  const emails = names.map((_, i) =>
    i ? "cozmeet.sample" + i + "@example.com" : email,
  );
  if (await User.exists({ email: { $in: emails } }))
    throw Error("Demo accounts already exist. Existing data left intact.");
  const [owner, ...members] = await User.insertMany(
    await Promise.all(
      names.map(async (name, i) => ({
        name,
        email: emails[i],
        password: await bcrypt.hash(
          i ? randomBytes(24).toString("hex") : password,
          12,
        ),
      })),
    ),
  );
  console.log("Local demo login", email, password);
  for (const [i, { text, image, video, comment }] of rows.entries()) {
    await Post.create({
      user: owner._id,
      text,
      image,
      video,
      hasVideo: !!video,
      hasImage: !!image,
      likes: members.slice(0, 1 + (i % 4)).map((m) => m._id),
      comments: [{ user: members[i % 4]._id, text: comment }],
    });
  }
  console.log(
    "Created",
    await Post.countDocuments({ user: owner._id }),
    "posts",
  );
} finally {
  await mongoose.disconnect();
}
