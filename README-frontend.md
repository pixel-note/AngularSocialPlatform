# Frontend (Angular) Setup Instructions

This project uses an Angular frontend. To keep this repository concise, the backend is scaffolded in `/server`. Use the Angular CLI to create the client app and then copy the provided component/service code into it.

1) If you don't have the Angular CLI installed:

```powershell
npm install -g @angular/cli
```

2) Create the Angular app (from repo root):

```powershell
cd c:/Users/Admin/AngularProj
npx -p @angular/cli ng new client --routing --style=scss
```

3) Install a helper HTTP library (optional):

```powershell
cd client
npm install jwt-decode
```

4) Replace or add the components and services below into your generated Angular project (files to create/update under `client/src/app`):

- `services/api.service.ts` — handles API calls to the backend.
- `components/login`, `components/signup`, `components/dashboard`, `components/friends`, `components/chat`, `components/profile` — basic components and their templates.
- Hook up routes in `app-routing.module.ts`.
- Add dark-mode toggling in `app.component.ts` and store preference in `localStorage`.

5) Run the frontend:

```powershell
cd client
ng serve
```

6) Make sure backend is running (`server`):

```powershell
cd c:/Users/Admin/AngularProj/server
npm install
copy .env.example .env
# edit .env to confirm credentials
npm run dev
```

Notes:
- The backend default port is `4000`. The Angular frontend expects the API at `http://localhost:4000/api`. Update `environment.ts` if you change it.
- For chatbots: create some users with usernames prefixed by `bot_` (e.g., `bot_alice`) — messages to them will auto-reply.

If you want, I can scaffold the Angular components and service files now and patch them into your `client` folder (if you've already created it). Tell me whether you'd like me to:
- scaffold Angular files into an existing `client` folder I can create here, or
- produce a patch you can paste into an Angular CLI-created app.
