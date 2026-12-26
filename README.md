# CozMeet

A mini social post application built with React, Vite, JavaScript, React Router, Axios, CSS, Express and Mongoose. Visitors can read the newest posts first. Registered members can post text, images or video, react, comment, edit their profile and follow people.

## Live deployment

- [Open CozMeet](https://cozmeet.vercel.app) or [browse the public feed](https://cozmeet.vercel.app/feed)
- [Backend health](https://cozmeet-api.onrender.com/health) and [public posts API](https://cozmeet-api.onrender.com/api/posts)
- [Public GitHub repository](https://github.com/akashmishra18/cozmeet)

The Vercel production build uses `VITE_API_URL=https://cozmeet-api.onrender.com/api`. The Render service runs the backend from `backend` with `CLIENT_ORIGIN=https://cozmeet.vercel.app npm start`. This startup assignment takes precedence over the initial dashboard placeholder. If changing domains, update the start command or set the dashboard variable and restore the plain `npm start` command. Render provides the database URI and signing key through a private file loaded with `DOTENV_CONFIG_PATH`. The database is hosted on Atlas. No production credentials are included in Git.

The public feed, API health, browser CORS, signed-out profile redirect and signup screen were checked on the live sites. The first request after inactivity may take longer while the free backend wakes up.

## Run locally

Use Node.js 24.x with npm, MongoDB Community, and three terminals opened at the repository root. Use a dedicated local MongoDB on port 27187. Skip the database startup if it is already running.

Install once from the project root on macOS or Linux.

```sh
npm ci --prefix backend
npm ci --prefix frontend
cp -n backend/.env.example backend/.env
openssl rand -hex 48
```

For a fresh installation, paste the generated value after JWT_SECRET= in backend/.env. Keep existing secrets on an already configured machine. No frontend environment file is necessary for local development. If changing the API address, copy frontend/.env.example to frontend/.env.development and edit its value.

Terminal 1 starts MongoDB on the loopback interface.

```sh
mkdir -p .mongo
mongod --dbpath "$PWD/.mongo" --bind_ip 127.0.0.1 --port 27187 --nounixsocket
```

Terminal 2 starts the API.

```sh
cd backend
npm run dev
```

Terminal 3 starts the frontend.

```sh
cd frontend
npm run dev -- --host 127.0.0.1 --strictPort
```

Open [CozMeet](http://127.0.0.1:5173/) or [the public feed](http://127.0.0.1:5173/feed). [API health](http://127.0.0.1:5058/health) returns OK when MongoDB responds. A new database starts empty. Create an account and publish a post. If Vite says a process already holds the project lock, use its running URL or stop it before restarting.

## Configuration

| Setting | Where | Required value |
| --- | --- | --- |
| MONGODB_URI | Render only in production | Atlas driver URI including the application database, e.g. `mongodb+srv://USER:ENCODED_PASSWORD@HOST/cozmeet?retryWrites=true&w=majority` |
| JWT_SECRET | Render only in production | Unique random secret, at least 32 characters. Blueprint generates it. For manual setup use `openssl rand -hex 48`. |
| CLIENT_ORIGIN | Render | Exact HTTPS Vercel production origin, e.g. `https://your-project.vercel.app`. No path. Multiple approved origins can be comma-separated. |
| NODE_ENV | Render | `production` |
| NODE_VERSION | Render | `24` |
| PORT | Render | Automatically provided. Local default is 5058. |
| VITE_API_URL | Vercel Production | Actual Render HTTPS origin followed by `/api`, e.g. `https://your-service.onrender.com/api` |

Examples are placeholders. Vite embeds the API URL at build time. A missing URL, localhost address, plain HTTP URL or wrong path fails the production build. The development server alone has a localhost fallback. Keep database credentials and signing keys out of the frontend, Git, screenshots and submitted archives. Never put secrets into VITE_ variables.

## Deployment checklist

1. **Repository.** Push this folder as the repository root to a Git host connected to Render and Vercel. Include both lockfiles, both .env.example files, render.yaml and frontend/vercel.json. Exclude .env files with values, .mongo, node_modules, dist, temporary certificates and ZIPs. Confirm the reviewer can access the repository.
2. **MongoDB Atlas.** Create a cluster and a database user with readWrite permission restricted to the cozmeet database. Choose Connect → Drivers → Node.js. Copy the URI, replace the username and password, percent-encode reserved characters in credentials, and insert /cozmeet before the query. Keep the provider's existing connection options. Do not use your Atlas dashboard password. No manual collections are needed.
3. **Render backend.** Create a Blueprint from the repository's render.yaml. Review its free web service settings. Enter MONGODB_URI and CLIENT_ORIGIN when prompted. If you don't know the Vercel domain yet, enter `https://pending.invalid` temporarily. This intentionally permits no actual frontend until step 6. The blueprint generates JWT_SECRET. Do not regenerate it on every deploy.
4. **Network access and startup.** In the Render service's Connect → Outbound view, copy the assigned IP ranges into the Atlas project's IP access list. Avoid a global allow rule. If the first deploy failed before the ranges were added, redeploy. Confirm the service URL with /health appended returns OK and /api/posts returns JSON. Save the actual HTTPS service URL. If configuring Render manually, use root backend, runtime Node, build `npm ci --omit=dev`, start `npm start`, health path /health and the environment settings above. Render supplies RENDER and PORT.
5. **Vercel frontend.** Import the same repository, choose root frontend, preset Vite, Node 24.x, install `npm ci`, build `npm run build`, output dist. Set VITE_API_URL for Production using the verified Render URL plus /api. Deploy. The included rewrite serves the React app on direct requests such as /feed and /profile. Do not override the rewrite.
6. **Finalize CORS.** Copy the actual Vercel production origin to CLIENT_ORIGIN on Render and save with redeploy. Check /health again. If using a custom domain or preview, allow its exact origin separately and set the corresponding Vercel environment. Do not use wildcard origins. Any frontend variable change needs a new Vercel build.
7. **Verify before submission.** Follow the live smoke test below. Share the public frontend URL, API health URL and repository link only after verification. If a reviewer needs credentials, create a separate limited demo user and share access privately. Local accounts do not transfer to Atlas.

Platform references include [Atlas connectivity](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/), [Render Blueprint settings](https://render.com/docs/blueprint-spec), [Render outbound addresses](https://render.com/docs/outbound-ip-addresses), [Vite environment settings](https://vite.dev/guide/env-and-mode) and [Vercel SPA rewrites](https://vercel.com/docs/frameworks/frontend/vite).

## Build and tests

The API suite always uses a fresh random database on local port 27187 and drops only that database. It never uses the configured Atlas URI. Start local MongoDB first. Run these commands from the repository root.

```sh
npm test --prefix backend
npm audit --prefix backend
npm audit --prefix frontend
```

After setting the actual URL, build the frontend locally for verification. Replace the example hostname first.

```sh
cd frontend
VITE_API_URL=https://your-service.onrender.com/api npm run build
npm run preview -- --host 127.0.0.1
```

The local preview can display static pages but an HTTPS-only production CORS policy will reject its HTTP API requests. Use the production Vercel origin for the live test. Keep your Render allowlist narrow. For routine local API work use the development commands above.

### Live smoke test

- Open /feed directly in a private window. Verify the real API host in the Network panel. Visitors can read but cannot publish, like or comment without signing in.
- Register user A. Try a duplicate email and an incorrect password. Verify logout, login and session restore after refresh.
- Publish text only, an image only, and a captioned image. Verify image preview, newest-first ordering and persistence after reload. Verify an empty submission and an invalid file are rejected.
- Sign in as user B in another browser. Like, unlike and like once more. Confirm one saved like. Add a comment and verify B's name and the comment after reloading as A. Check that only A can delete A's post.
- Check video playback, profile editing, following, search, mobile layout and direct links. The Following tab displays posts by followed accounts. Click a user's name to see their public profile.
- In the Atlas application database confirm exactly users and posts. Passwords should be bcrypt hashes. Comments and like IDs belong inside posts. Do not publish database screenshots containing confidential fields.

## REST API

Routes below are relative to /api. Send Authorization with a Bearer JWT on member routes. Authentication responses provide a token and the account. Errors use a message field. GET /health is outside /api and returns 503 if the database is unavailable.

| Method and path | Access | Request or purpose |
| --- | --- | --- |
| POST /auth/register | Public | JSON name, email and password |
| POST /auth/login | Public | JSON email and password |
| GET /auth/me | Member | Current account |
| GET /posts | Public | Ten newest posts and more flag. Optional before, author, liked, following, id, media=1 and q |
| POST /posts | Member | JSON text or multipart text, image or video. One attachment maximum. |
| DELETE /posts/:id | Owner | Delete post with comments and reactions |
| GET /posts/:id/image | Public | WebP photo |
| GET /posts/:id/video | Public | H.264 MP4 including byte range requests |
| POST /posts/:id/like | Member | Atomic toggle using set operations |
| GET /posts/:id/comments | Public | Comments with authors |
| POST /posts/:id/comments | Member | JSON text, up to 500 characters |
| GET /posts/sidebar | Member | Account totals, recent comments and members |
| GET /users | Public | Search by q with cursor before |
| GET /users/:id | Public | Profile and counts |
| GET /users/:id/photo/:kind | Public | avatar or cover |
| GET /users/:id/connections | Public | list=followers or list=following, optional q and before |
| PATCH /users/me | Member | name, handle, bio, location, website, optional multipart avatar and cover, remove_avatar=1 or remove_cover=1 |
| PUT or DELETE /users/:id/follow | Member | Follow or unfollow |

## Data, security and scope

- Only users and posts are application collections. Users store bcrypt password hashes, profile fields, images and IDs of followed members. Followers are derived from indexed relationships. Posts store author references, text up to 3,000 characters, optional media, unique like references and embedded comments. Public profiles include posts, likes and connections. Emails and password hashes stay out of public responses.
- Multer handles uploads in memory. Sharp validates and resizes JPEG, PNG or WebP images up to 5 MiB and 25 megapixels. MP4Box checks H.264 MP4 containers up to 10 MiB. Videos are not transcoded. MongoDB stores media, so deployments need no persistent local disk. Embedded comments and media share the document size limit. Monitor upload memory and storage before scaling.
- Helmet, API throttling and an explicit CORS allowlist are enabled. Bearer JWTs expire after seven days. Logout removes the browser token from local storage. It does not invalidate a copied token before expiration. Rate limits are per running process. This assignment has no password recovery or email verification.
- No automatic seeding, mock API or hardcoded feed runs on startup. The optional backend/demo/seed.js is strictly for local sample content. It inserts fictional accounts into loopback MongoDB only. Do not run it for submission. The flower video is an integration test fixture. The loading clip is user-supplied and silent. Confirm permission to publish it before going live.

### Sample media credits

The silent [flower clip](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4) is from MDN's CC0 samples. Optional Unsplash images show a [lake](https://images.unsplash.com/photo-1470770841072-f978cf4d019e), [hills](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05), [coffee](https://images.unsplash.com/photo-1495474472287-4d71bcdd2085) and a [night street](https://images.unsplash.com/photo-1519608487953-e999c86e7455).
