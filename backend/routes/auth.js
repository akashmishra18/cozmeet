import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { login, register } from "../controllers/auth.js";
import { auth } from "../middleware/auth.js";
const router = Router();
router.get("/me", auth, (req, res) =>
  res.set("Cache-Control", "no-store").json(req.user),
);
router.use(
  rateLimit({
    windowMs: 900000,
    limit: 30,
    message: { message: "Too many attempts. Try again in 15 minutes." },
  }),
);
router.post("/register", register);
router.post("/login", login);
export default router;
