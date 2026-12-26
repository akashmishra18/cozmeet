import mongoose from "mongoose";
const user = {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true,
};
const schema = new mongoose.Schema(
  {
    user,
    text: { type: String, maxLength: 3000 },
    image: { type: Buffer, select: false },
    hasImage: Boolean,
    video: { type: Buffer, select: false },
    hasVideo: Boolean,
    likes: [user],
    comments: [
      {
        user,
        text: { type: String, required: true, maxLength: 500 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);
schema.index({ user: 1, _id: -1 });
export default mongoose.model("Post", schema);
