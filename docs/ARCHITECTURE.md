# Architecture

## Working application (not in this repository)

```mermaid
flowchart TD
  A[Published rolls and lists] --> B[Python: read or OCR, match, group, check, load]
  B --> D[(D1: records, field entries, history)]
  U[Volunteer and organiser web app, service worker] <--> X[Cloudflare Access: email one-time code]
  X <--> W[Worker: TypeScript, Hono]
  W <--> D
  W <--> R[(R2: photographs)]
  W <--> O[Durable Object: live updates]
```

- **Ingestion.** One register per area, built from that area's published files. Verification scripts compare loaded data with the sources.
- **Comparison.** Mainly by voter ID; name, relative and age suggest matches where an ID changed. Done before loading, not inside the app.
- **Households.** House numbers are normalised and grouped. In Trilokpuri a household can span two parts; in several other areas the grouping key includes the part, so members listed in another part appear on a separate card.
- **Access.** Cloudflare Access in front of the whole site; area restrictions enforced on the server.
- **Offline.** Three Delhi areas keep a copy and queue saves. Newer areas need a connection.
- **Independent deployment.** A separate generic starter app (MIT, no voter data, invite-code login) exists. It is not yet public and its cloud setup has not been tried on a fresh account.

## This showcase

Static HTML, CSS and JavaScript. No server code, database, storage, analytics or third-party requests. The Content Security Policy sets `connect-src 'none'` and `form-action 'none'`, so the page cannot send data anywhere. Demo state lives in memory and is lost on reload.
