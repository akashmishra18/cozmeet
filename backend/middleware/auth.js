import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/index.js";
import { check } from "../utils/check.js";
export async function auth(req, res, next) {
  let id;
  try {
    id = jwt.verify(
      req.get("authorization")?.match(/^Bearer (.+)$/)?.[1],
      JWT_SECRET,
      { algorithms: ["HS256"] },
    ).sub;
  } catch {
    check(false, "Please sign in again.", 401);
  }
  req.user = await User.findById(id);
  check(req.user, "Please sign in again.", 401);
  next();
}
