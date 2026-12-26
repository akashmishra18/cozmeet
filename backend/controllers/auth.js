import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import validator from "validator";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/index.js";
import { check, field } from "../utils/check.js";
function credentials(req) {
  const email = field(req.body?.email, 254).toLowerCase();
  check(validator.isEmail(email), "Enter a valid email address.");
  const password = req.body.password;
  check(
    typeof password === "string" &&
      password.trim().length >= 8 &&
      Buffer.byteLength(password) <= 72,
    "Use at least 8 non-padding characters and at most 72 bytes for your password.",
  );
  return { email, password };
}
function session(res, account) {
  const { password, ...user } = account.toObject();
  res.set("Cache-Control", "no-store").json({
    token: jwt.sign({ sub: String(user._id) }, JWT_SECRET, { expiresIn: "7d" }),
    user,
  });
}
export async function register(req, res) {
  const { email, password } = credentials(req);
  const name = field(req.body.name, 60, 2);
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
  });
  session(res.status(201), user);
}
export async function login(req, res) {
  const { email, password } = credentials(req);
  const user = await User.findOne({ email }).select("+password");
  check(
    user && (await bcrypt.compare(password, user.password)),
    "Incorrect email or password.",
    401,
  );
  session(res, user);
}
