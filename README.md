# ONECLICKMED Tutorial (Standalone App)

## Run locally
1. `cd ONECLICKMED-tutorial`
2. `npm install`
3. Copy `.env.example` to `.env` and fill values.
4. `npm run dev`

## Routes
- `/login`
- `/dashboard`
- `/tutorials`
- `/tutorials/[id]`

## APIs
- `POST /api/auth/login`
- `GET /api/auth/session`
- `POST /api/auth/logout`
- `POST /api/tutorials`
- `GET /api/tutorials`
- `GET /api/tutorials/:id`
