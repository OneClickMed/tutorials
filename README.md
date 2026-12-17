# ONECLICKMED Tutorial (Standalone App)

## Run locally
1. `cd ONECLICKMED-tutorial`
2. `npm install`
3. Copy `.env.example` to `.env` and fill values.
4. `npm run dev`

## Tutorial files

The app loads, searches, and saves tutorials as JSON files in `content/tutorials/`.
Use Dashboard → Drafts to view unpublished tutorials. Publishing a tutorial makes
its local file visible in the public catalog. Firebase handles staff sign-in.

To load the optional sample tutorials in the workspace's `seeddata.js`, run
`npm run seed:import`. The command creates local files and skips existing filenames.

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
- `PATCH /api/tutorials/:id`
- `DELETE /api/tutorials/:id`
