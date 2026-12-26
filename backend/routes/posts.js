import { Router } from "express";
import multer from "multer";
import { auth } from "../middleware/auth.js";
import * as posts from "../controllers/posts.js";
const router = Router();
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 1, fieldSize: 16000 },
});
router.param("id", (req, res, next, id) => {
  posts.valid(id);
  next();
});
router.get("/:id/image", posts.image);
router.get("/:id/video", posts.video);
router.get("/", posts.list);
router.get("/:id/comments", posts.comments);
router.use(auth);
router.get("/sidebar", posts.sidebar);
router.post(
  "/",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "video", maxCount: 1 },
  ]),
  posts.create,
);
router.delete("/:id", posts.remove);
router.post("/:id/like", posts.toggle);
router.post("/:id/comments", posts.comment);
export default router;
