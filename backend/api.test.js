import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
// Never use the application's connection or credentials for integration tests.
process.env.MONGODB_URI = "mongodb://127.0.0.1:27187/test_" + randomUUID();
process.env.JWT_SECRET = randomUUID() + randomUUID();
process.env.CLIENT_ORIGIN = "https://client.example.test";
const { default: app } = await import("./app.js");
import User from "./models/User.js";
import sharp from "sharp";
test("CozMeet integration", async (t) => {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  await once(server, "listening");
  await User.init();
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(base + "/health")).status, 200);
  const preflight = await fetch(base + "/api/posts", {
    method: "OPTIONS",
    headers: {
      Origin: process.env.CLIENT_ORIGIN,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Authorization,Content-Type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    process.env.CLIENT_ORIGIN,
  );
  assert.match(preflight.headers.get("access-control-allow-methods"), /PATCH/);
  assert.match(
    preflight.headers.get("access-control-allow-headers"),
    /Authorization/i,
  );
  const denied = await fetch(base + "/api/posts", {
    headers: { Origin: "https://untrusted.example.test" },
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
  let token = "";
  async function call(path, data, status = 200, method) {
    const form = data instanceof FormData;
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method: method || (data ? "POST" : "GET"),
        headers: {
          authorization: "Bearer " + token,
          ...(!form && { "Content-Type": "application/json" }),
        },
        body: !data ? undefined : form ? data : JSON.stringify(data),
      },
    );
    const result = response.headers.get("content-type").includes("json")
      ? await response.json()
      : await response.arrayBuffer();
    assert.equal(response.status, status, JSON.stringify(result));
    return result;
  }
  const account = {
    name: "Test One",
    email: "one@example.org",
    password: "test password",
  };
  await call("auth/me", null, 401);
  await call("auth/register", { ...account, password: "short" }, 400);
  const first = await call("auth/register", account, 201);
  assert.ok(!first.user.password);
  const claims = jwt.verify(first.token, process.env.JWT_SECRET, {
    algorithms: ["HS256"],
  });
  assert.equal(claims.sub, first.user._id);
  assert.ok(claims.exp > claims.iat);
  assert.ok(
    await bcrypt.compare(
      account.password,
      (await User.findById(first.user._id).select("+password")).password,
    ),
  );
  token = "invalid";
  await call("auth/me", null, 401);
  token = jwt.sign({ sub: first.user._id }, process.env.JWT_SECRET, {
    expiresIn: -60,
  });
  await call("auth/me", null, 401);
  await call("auth/register", account, 409);
  assert.notEqual(
    (await User.findOne().select("+password")).password,
    account.password,
  );
  await call("auth/login", { ...account, password: "bad password" }, 401);
  token = (await call("auth/login", account)).token;
  assert.equal((await call("auth/me"))._id, first.user._id);
  await call("posts", { text: " " }, 400);
  const post = await call("posts", { text: "Hello [world]" }, 201);
  const png = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  const form = new FormData();
  form.set("image", new Blob(["not png"], { type: "image/png" }), "a.png");
  await call("posts", form, 400);
  form.set(
    "image",
    new Blob([Buffer.alloc(5242881)], { type: "image/png" }),
    "big.png",
  );
  await call("posts", form, 400);
  form.set("image", new Blob([png], { type: "image/png" }), "a.png");
  const photo = await call("posts", form, 201);
  assert.ok(photo.hasImage && !photo.image);
  assert.equal(
    (
      await sharp(
        Buffer.from(await call("posts/" + photo._id + "/image")),
      ).metadata()
    ).format,
    "webp",
  );
  form.set("text", "two");
  const both = await call("posts", form, 201);
  assert.ok(both.hasImage && both.text === "two");
  const clip = new FormData();
  clip.set("video", new Blob(["invalid"], { type: "video/mp4" }), "bad.mp4");
  await call("posts", clip, 400);
  clip.set(
    "video",
    new Blob([readFileSync("demo/flower.mp4")], { type: "video/mp4" }),
    "flower.mp4",
  );
  const movie = await call("posts", clip, 201);
  assert.ok(movie.hasVideo && !movie.video);
  const link =
    "http://127.0.0.1:" + server.address().port + "/api/posts/" + movie._id;
  const partial = await fetch(link + "/video", {
    headers: { Range: "bytes=0-19" },
  });
  assert.equal(partial.status, 206);
  assert.equal((await partial.arrayBuffer()).byteLength, 20);
  const remove = () =>
    fetch(link, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token },
    });
  const owner = token;
  token = "";
  assert.equal((await remove()).status, 401);
  token = (
    await call(
      "auth/register",
      { ...account, email: "viewer@example.org" },
      201,
    )
  ).token;
  assert.equal((await remove()).status, 404);
  token = owner;
  assert.equal((await remove()).status, 200);
  assert.equal((await fetch(link + "/video")).status, 404);
  token = "";
  const publicFeed = (await call("posts")).posts;
  assert.deepEqual(
    publicFeed.map((p) => p._id),
    [both._id, photo._id, post._id],
  );
  assert.ok(
    publicFeed.every(
      (p) => !p.user.email && !p.user.password && !p.image && !p.video,
    ),
  );
  assert.equal(publicFeed[1].text, "");
  assert.equal(publicFeed[2].hasImage, false);
  await call("posts/" + post._id + "/like", {}, 401);
  await call("posts/" + post._id + "/comments", { text: "No" }, 401);
  await call("users/me", { name: "Guest" }, 401, "PATCH");
  assert.equal((await call("posts?q=%5B")).posts.length, 1);
  await call("posts", { text: "no" }, 401);
  const other = await call(
    "auth/register",
    { ...account, email: "two@example.org", name: "Test Two" },
    201,
  );
  token = other.token;
  const url = "posts/" + post._id;
  await call("posts/bad/like", {}, 400);
  for (const n of [1, 0, 1])
    assert.equal((await call(url + "/like", {})).likes.length, n);
  await Promise.all([call(url + "/like", {}), call(url + "/like", {})]);
  assert.deepEqual((await call("posts?id=" + post._id)).posts[0].likes, [
    other.user._id,
  ]);
  await call(url + "/comments", { text: " " }, 400);
  await call(url + "/comments", { text: "Hi" }, 201);
  const [reply] = await call(url + "/comments");
  assert.equal(reply.user.name, other.user.name);
  assert.equal(reply.user._id, other.user._id);
  assert.equal(reply.text, "Hi");
  assert.ok(!reply.user.email && !reply.user.password);
  const persisted = await mongoose.connection
    .collection("posts")
    .findOne({ _id: new mongoose.Types.ObjectId(post._id) });
  assert.equal(persisted.comments[0].user.toString(), other.user._id);
  assert.equal(persisted.likes.length, 1);
  assert.equal(persisted.likes[0].toString(), other.user._id);
  assert.equal((await call("posts/sidebar")).activity[0].id, post._id);
  const path = "users/" + first.user._id;
  const own = "users/" + other.user._id;
  await call(own + "/follow", null, 400, "PUT");
  for (let i = 0; i < 2; i++)
    assert.deepEqual(
      (await call(path + "/follow", null, 200, "PUT")).following,
      [first.user._id],
    );
  assert.equal((await call(path)).followers, 1);
  assert.equal((await call(own)).following, 1);
  assert.equal(
    (await call(path + "/connections?list=followers")).people[0]._id,
    other.user._id,
  );
  assert.equal(
    (await call(own + "/connections?list=following")).people[0]._id,
    first.user._id,
  );
  assert.equal(
    (await call("posts?following=" + other.user._id)).posts.length,
    3,
  );
  await call(path + "/follow", null, 200, "DELETE");
  assert.equal((await call(path)).followers, 0);
  await call("users/me", { website: "javascript:alert(1)" }, 400, "PATCH");
  const edit = new FormData();
  edit.set("bio", "Loves photos");
  edit.set("handle", "Traveller");
  edit.set("avatar", new Blob([png], { type: "image/png" }), "a.png");
  edit.set("cover", new Blob([png], { type: "image/png" }), "c.png");
  const saved = await call("users/me", edit, 200, "PATCH");
  assert.ok(saved.avatarVersion && !saved.avatar && !saved.password);
  assert.equal((await call("users?q=traveller")).people[0].bio, "Loves photos");
  const publicUser = await call(own);
  assert.ok(!publicUser.email && !publicUser.password);
  assert.equal(
    (await sharp(Buffer.from(await call(own + "/photo/avatar"))).metadata())
      .width,
    400,
  );
  assert.equal(
    (await sharp(Buffer.from(await call(own + "/photo/cover"))).metadata())
      .format,
    "webp",
  );
  await call("users/me", { remove_avatar: "1" }, 200, "PATCH");
  await call(own + "/photo/avatar", null, 404);
  token = owner;
  await call("users/me", { handle: "traveller" }, 409, "PATCH");
  token = other.token;
  for (let i = 0; i < 9; i++) await call("posts", { text: String(i) }, 201);
  const page = await call("posts");
  assert.ok(page.more);
  assert.equal(
    (await call("posts?before=" + page.posts.at(-1)._id)).posts.length,
    2,
  );
  assert.deepEqual(
    (await mongoose.connection.db.listCollections().toArray())
      .map((c) => c.name)
      .sort(),
    ["posts", "users"],
  );
});
