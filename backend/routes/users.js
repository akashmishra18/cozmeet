import { Router } from "express";
import multer from "multer";
import { auth } from "../middleware/auth.js";
import { valid } from "../controllers/posts.js";
import * as users from "../controllers/users.js";
const router = Router();
const upload = multer({
  limits: { files: 2, fileSize: 5242880, fields: 8, fieldSize: 2048 },
});
router.param("id", (req, res, next, id) => {
  valid(id);
  next();
});
router.get("/", users.people);
router.patch(
  "/me",
  auth,
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  users.edit,
);
router.get("/:id", users.profile);
router.get("/:id/connections", users.people);
router.get("/:id/photo/:kind", users.photo);
router.put("/:id/follow", auth, users.follow);
router.delete("/:id/follow", auth, users.follow);
export default router;
