# Studex Droid Factory — Connected Mobile Dashboard

Mobile-first unified hub: Three.js steel bull intro, per-agent chat (OS Model Bridge), Phathu voice tab, deployments board, and links to media vault, call centre, and Showtime.

## Run with media vault (`/hub`)

```bash
cd dashboard
npm install
npm run build:hub
cd ..
PORT=3000 python3 app.py
```

Open <http://localhost:3000/hub>

## Standalone (publish / dev)

```bash
cd dashboard
npm install
npm run build
npm start
```

Open <http://localhost:3010>

## Bridge env (optional)

See [`model-bridge/.env.example`](../model-bridge/.env.example). Export vars in the shell running Flask or `dashboard/server.js`. Without them, UI stays in **sample data mode**.