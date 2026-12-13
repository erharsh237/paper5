---
trigger: always_on
description: Always use npm run start:all when starting local dev servers in SprintOS / Paper5.
---

# Local Dev Server Rule

- Whenever starting or restarting the local development server(s) in `e:\sprintos`, **always use `npm run start:all`** (via `scripts/start-all.mjs`) instead of running `npm run dev` or `npm run console` individually, unless the user explicitly asks for only one specific service.
- `npm run start:all` automatically starts and coordinates:
  - SprintOS Web App (`http://localhost:3000`)
  - Admin / Owner Console (`http://localhost:5174`)
  - Paperclip AI Engine (`http://localhost:3100`)
- If the user's first prompt in a new session asks to start the server/app/console, run `npm run start:all` right away as a daemon.
