import mongoose from "mongoose";
export default mongoose.model(
  "User",
  new mongoose.Schema(
    {
      name: { type: String, required: true, maxLength: 60 },
      email: { type: String, required: true, unique: true },
      bio: { type: String, default: "", maxLength: 160 },
      handle: { type: String, unique: true, sparse: true },
      location: { type: String, maxLength: 60 },
      website: { type: String, maxLength: 200 },
      avatar: { type: Buffer, select: false },
      cover: { type: Buffer, select: false },
      avatarVersion: String,
      coverVersion: String,
      following: [
        { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
      ],
      password: { type: String, required: true, select: false },
    },
    { timestamps: { updatedAt: false } },
  ),
);
