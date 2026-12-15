# PillTwin

Keep a list of your medicines by photographing the box, checking what was read, and saving it.
PillTwin does not give medical advice.

**Status:** the screens are built. The backend (photo reading and checks) is not, so photo
scans show an error for now. Typing a medicine in and saving it works.

## Run the frontend

Needs Node 24 (the version it was built with).

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. To try it on a phone on the same Wi-Fi, run
`npm run dev -- --host` and open the Network address it prints.

Checks: `npm run typecheck`, `npm run lint`, `npm run build`.
