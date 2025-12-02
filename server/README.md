# Social Backend (Express + MongoDB)

This is a minimal backend for the small social media app.

Features:
- Register / Login (JWT)
- Posts (feed + create)
- Users (list, friend/unfriend)
- Messages with very simple chatbot auto-reply for usernames starting with `bot_`

Quick start:

1. Install dependencies:

```powershell
cd server
npm install
```

2. Create `.env` from `.env.example` and set `MONGO_URI` and `JWT_SECRET`.

By default `.env.example` now shows a local MongoDB URI example:

```text
MONGO_URI=mongodb://localhost:27017/socialdb
```

If you run a local MongoDB server, the app will create/use the `socialdb` database. If you prefer Atlas, replace `MONGO_URI` with your Atlas connection string.

3. Run in dev mode:

```powershell
npm run dev
```

API endpoints (base `/api`):
- `POST /api/auth/register` { username, email, password }
- `POST /api/auth/login` { emailOrUsername, password }
- `GET /api/users` (requires `Authorization: Bearer <token>`)
- `PUT /api/users/:id/friend` (toggle friend)
- `GET /api/users/me`
- `GET /api/posts` (feed)
- `POST /api/posts` { content }
- `GET /api/messages/:userId`
- `POST /api/messages` { to, content }

Frontend: I recommend scaffolding an Angular app with the Angular CLI and then using the frontend code snippets in `README-frontend.md` (provided in the root) to add components and services for Login/Signup/Dashboard/Friends/Chat/Profile and to toggle dark mode.
