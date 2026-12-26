import { validateVideo } from "../utils/video.js";
import Post from "../models/Post.js";
import User from "../models/User.js";
import { check, field } from "../utils/check.js";
import { encode } from "../utils/image.js";
import mongoose from "mongoose";
const populate = [
  { path: "user", select: "name avatarVersion handle" },
  { path: "comments.user", select: "name avatarVersion handle" },
];
export function valid(id) {
  check(
    typeof id === "string" && mongoose.isObjectIdOrHexString(id),
    "Invalid ID.",
  );
}
function found(doc) {
  check(doc, "Post not found.", 404);
  return doc;
}
export async function create(req, res) {
  const text = field(req.body?.text ?? "", 3000, 0);
  const photo = req.files?.image?.[0];
  const clip = req.files?.video?.[0];
  check(text || photo || clip, "Write something or add a photo or video.");
  check(!photo || photo.size <= 5242880, "Choose an image up to 5 MB.");
  const image = await encode(photo);
  const video = clip && validateVideo(clip);
  const post = await Post.create({
    text,
    user: req.user._id,
    image,
    hasImage: !!image,
    video,
    hasVideo: !!video,
  });
  res.status(201).json(await Post.findById(post._id).populate(populate));
}
export async function image(req, res) {
  const post = await Post.findById(req.params.id).select("image");
  found(post?.image);
  res.set("Cache-Control", "no-cache").type("webp").send(post.image);
}
export async function list(req, res) {
  const { before, author, q, liked, media, id } = req.query;
  check(media === undefined || media === "1", "Invalid media filter.");
  const filter = {};
  if (req.query.following !== undefined) {
    valid(req.query.following);
    const member = await User.findById(req.query.following).select("following");
    check(member, "Member not found.", 404);
    filter.$and = [{ user: { $in: member.following } }];
  }
  if (before !== undefined) {
    valid(before);
    filter._id = { $lt: before };
  }
  if (author !== undefined) {
    valid(author);
    filter.user = author;
  }
  if (id !== undefined) {
    valid(id);
    filter._id = id;
  }
  if (liked !== undefined) {
    valid(liked);
    filter.likes = liked;
  }
  if (media === "1")
    filter.$and = [
      ...(filter.$and || []),
      { $or: [{ hasImage: true }, { hasVideo: true }] },
    ];
  if (q !== undefined) {
    const pattern = new RegExp(
      field(q, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { text: pattern },
      {
        user: {
          $in: await User.find({
            $or: [{ name: pattern }, { handle: pattern }],
          }).distinct("_id"),
        },
      },
    ];
  }
  const posts = await Post.find(filter)
    .sort({ _id: -1 })
    .limit(11)
    .populate(populate);
  res.json({ posts: posts.slice(0, 10), more: posts.length > 10 });
}
export async function toggle(req, res) {
  const uid = req.user._id;
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    [
      {
        $set: {
          likes: {
            $cond: [
              { $in: [uid, "$likes"] },
              { $setDifference: ["$likes", [uid]] },
              { $setUnion: ["$likes", [uid]] },
            ],
          },
        },
      },
    ],
    { updatePipeline: true, returnDocument: "after" },
  ).select("likes");
  res.json(found(post));
}
export async function comment(req, res) {
  const text = field(req.body?.text, 500);
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: { user: req.user._id, text } } },
    { returnDocument: "after", runValidators: true },
  )
    .select("comments")
    .populate("comments.user", "name avatarVersion handle");
  res.status(201).json(found(post).comments);
}
export async function comments(req, res) {
  res.json(
    found(
      await Post.findById(req.params.id)
        .select("comments")
        .populate("comments.user", "name avatarVersion handle"),
    ).comments,
  );
}
export async function sidebar(req, res) {
  res.set("Cache-Control", "no-store");
  const [stats, people, recent, followers] = await Promise.all([
    Post.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          posts: { $sum: 1 },
          likes: { $sum: { $size: "$likes" } },
          comments: { $sum: { $size: "$comments" } },
        },
      },
    ]),
    User.find({ _id: { $ne: req.user._id } })
      .sort({ _id: -1 })
      .limit(5)
      .select("name avatarVersion handle"),
    Post.find({ "comments.0": { $exists: true } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select({ comments: { $slice: -4 }, user: 1 })
      .populate(populate),
    User.countDocuments({ following: req.user._id }),
  ]);
  const activity = recent
    .flatMap((post) =>
      post.comments.map((c) => ({
        id: post._id,
        author: post.user,
        by: c.user,
        date: c.createdAt,
      })),
    )
    .sort((a, b) => b.date - a.date)
    .slice(0, 4);
  res.json({
    stats: { ...stats[0], followers, following: req.user.following.length },
    people,
    activity,
  });
}

export async function remove(req, res) {
  found(
    await Post.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    }).select("_id"),
  );
  res.json({ deleted: true });
}
export async function video(req, res) {
  const post = await Post.findById(req.params.id).select("video");
  const bytes = found(post?.video);
  res
    .type("video/mp4")
    .set({ "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
  const ranges = req.range(bytes.length);
  if (!ranges) return res.send(bytes);
  if (!Array.isArray(ranges) || ranges.type !== "bytes" || ranges.length !== 1)
    return res
      .status(416)
      .set("Content-Range", "bytes */" + bytes.length)
      .end();
  const { start, end } = ranges[0];
  res
    .status(206)
    .set("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length)
    .send(bytes.subarray(start, end + 1));
}
