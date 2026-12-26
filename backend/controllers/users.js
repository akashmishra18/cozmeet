import { randomUUID } from "node:crypto";
import sharp from "sharp";
import validator from "validator";
import User from "../models/User.js";
import Post from "../models/Post.js";
import { check, field } from "../utils/check.js";
import { encode } from "../utils/image.js";
import { valid } from "./posts.js";
const summary = "name handle bio avatarVersion";
async function member(id, projection) {
  const user = await User.findById(id).select(projection).lean();
  check(user, "Member not found.", 404);
  return user;
}
export async function profile(req, res) {
  const id = req.params.id;
  const [user, posts, followers] = await Promise.all([
    member(id, summary + " location website coverVersion createdAt following"),
    Post.countDocuments({ user: id }),
    User.countDocuments({ following: id }),
  ]);
  res.json({
    ...user,
    posts,
    followers,
    following: user.following?.length || 0,
  });
}
export async function people(req, res) {
  const { id } = req.params;
  const { list, before, q } = req.query;
  const filter = {};
  if (id) {
    check(
      ["followers", "following"].includes(list),
      "Invalid connection type.",
    );
    const user = await member(id, "following");
    if (list === "following") filter._id = { $in: user.following || [] };
    else filter.following = id;
  }
  if (before !== undefined) {
    valid(before);
    filter._id = { ...filter._id, $lt: before };
  }
  if (q !== undefined) {
    const pattern = new RegExp(
      field(q, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [{ name: pattern }, { handle: pattern }];
  }
  const users = await User.find(filter)
    .select(summary)
    .sort({ _id: -1 })
    .limit(21);
  res.json({ people: users.slice(0, 20), more: users.length > 20 });
}
export async function photo(req, res) {
  const { kind, id } = req.params;
  check(["avatar", "cover"].includes(kind), "Invalid photo.");
  const user = await member(id, kind);
  check(user[kind], "Photo not found.", 404);
  res.type("webp").set("Cache-Control", "no-cache").send(user[kind].buffer);
}
export async function follow(req, res) {
  const id = req.params.id;
  check(!req.user._id.equals(id), "You cannot follow yourself.");
  await member(id, "_id");
  const op = req.method === "PUT" ? "$addToSet" : "$pull";
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { [op]: { following: id } },
    { returnDocument: "after" },
  ).select("following");
  res.json({ following: updated.following });
}
export async function edit(req, res) {
  const data = req.body || {};
  const set = {},
    unset = {};
  for (const [key, max] of Object.entries({
    name: 60,
    bio: 160,
    location: 60,
    website: 200,
  })) {
    if (data[key] !== undefined)
      set[key] = field(data[key], max, key === "name" ? 2 : 0);
  }
  if (set.website)
    check(
      validator.isURL(set.website, {
        protocols: ["http", "https"],
        require_protocol: true,
        disallow_auth: true,
      }),
      "Use a full website URL starting with https:// or http://.",
    );
  if (data.handle !== undefined) {
    const handle = field(data.handle, 20, 0).toLowerCase();
    if (handle) {
      check(
        /^[a-z0-9_]{3,20}$/.test(handle),
        "Use 3–20 letters, numbers or underscores for your username.",
      );
      set.handle = handle;
    } else unset.handle = 1;
  }
  for (const key of ["avatar", "cover"]) {
    const file = req.files?.[key]?.[0];
    if (file) {
      const image = await encode(file);
      set[key] =
        key === "avatar"
          ? await sharp(image).resize(400, 400).webp().toBuffer()
          : image;
      set[key + "Version"] = randomUUID();
    } else if (data["remove_" + key] === "1") {
      unset[key] = 1;
      unset[key + "Version"] = 1;
    }
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: set, $unset: unset },
    { returnDocument: "after", runValidators: true },
  );
  res.set("Cache-Control", "no-store").json(user);
}
