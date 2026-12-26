# CozMeet submission audit

Local verification used Node 24.14.0, npm 11.9.0, MongoDB and Chrome on macOS. The production frontend and real API ran on separate local HTTPS test origins using a temporary certificate. No cloud deployment or live Atlas connection was attempted. Platform settings still require the checks in README.md.

## Findings and changes

- A missing production API URL previously fell back to loopback. Builds now require an HTTPS URL ending in /api. Missing, localhost and missing-path builds were rejected. The clean bundle contained the configured test endpoint and no local API fallback.
- Added a Render Blueprint, database-aware health checks, explicit startup configuration validation and graceful shutdown. Render starts the API on its assigned port on all interfaces. Vercel's SPA rewrite remains in place with frontend security headers.
- CORS validates exact origins, allows the required authorization and content headers and rejects unapproved browser origins. API authorization is enforced separately. The browser request timeout allows more time for service startup.
- Fixed stale entries after unliking from a profile Likes tab, preserved the composer during pagination, and guarded against delayed unauthorized responses clearing a newer session.
- Reviewed the client service, router, auth context, forms, feed, profile, media and interactions alongside the Express routes, middleware, controllers, Mongoose schemas, upload validation, environment handling and deployment files. No redesign or data migration was performed.

## Local verification results

| Area | Result |
| --- | --- |
| Dependency installation | Clean npm ci for frontend and npm ci --omit=dev for backend passed. Both npm audits reported zero known vulnerabilities at check time. |
| Authentication | Signup, duplicate email, password validation, bcrypt comparison, login, signed JWT claims, expired and invalid tokens, protected actions, browser logout and reload passed. |
| Publishing | Text only, image only, text with image, preview, empty post rejection, invalid and oversized images, video upload, byte ranges and browser playback passed. |
| Public feed | Anonymous reads, newest-first order, search, pagination, direct navigation, signup redirect and persistence after reload passed. |
| Reactions | Like/unlike, concurrent toggle parity, one stored user reference, named comments and direct MongoDB assertions passed. |
| Profiles and ownership | Profile editing, avatar and cover, duplicate username, public field filtering, following, unfollowing, connections, owner-only deletion and unauthorized write rejection passed. |
| Database | Clean startup produced an empty feed. The temporary test databases and existing local application database each contained exactly users and posts. |
| Production configuration | npm start, /health, OPTIONS preflight, allowed and denied origins, Vite production build, local HTTPS browser flow and responsive width checks passed. JSON and YAML parsed locally. |
| Hosted services | Pending Atlas credentials and network access, Render provisioning, Vercel build, final CORS origin and live smoke test. |

Run the repeatable API suite with npm test from backend. Its temporary database is separate from the app. Use the README smoke checklist for hosted browser verification.

## Data and remaining risks

The application reads and writes social data through Express and MongoDB. Browser-only state includes the session token, navigation, upload previews, clipboard, UI notices and animations. The loading clip is decorative. Optional local sample records are persisted fixtures, not real members or production content. The submission excludes the local database, credentials, dependencies and generated build output. A fresh Atlas database has no sample accounts.

The audit is a code review and functional test, not an independent penetration test. A copied JWT remains usable until expiry. Browser storage requires protection against injected scripts. Media processing uses memory and embedded comments share each MongoDB document's storage limit. Confirm publication rights to the supplied loader before public release.
