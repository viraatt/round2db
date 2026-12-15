# CampusShare

Stage 1 includes account authentication, city-based public community discovery, community creation and joining, and the protected Home placeholder. Item and request schemas exist, but their routes, services, and the return reconciler are not part of this stage.

## Requirements

- Node.js and npm
- MongoDB running locally (the example URI uses `127.0.0.1:27017`)

## Install and run

Open two PowerShell terminals from the project root.

**API terminal**

```powershell
Set-Location .\server
Copy-Item .env.example .env
# Edit .env and replace JWT_SECRET before use.
npm install
npm run dev
```

**Client terminal**

```powershell
Set-Location .\client
npm install
npm run dev
```

The client is served at `http://localhost:5173`; the API listens at `http://localhost:5000`. The client development script compiles and watches Tailwind CSS before starting Vite.

## Checks

```powershell
# From .\server
npm test

# From .\client
npm run build
```

## Stage 1 browser checklist

1. Register with a name, email, password, and city; city suggestions come from public communities.
2. Log in and confirm onboarding shows public communities for the selected city, with popularity ordering and search.
3. Create a public community and confirm it is joined and selected as active.
4. Create a private community and confirm its invite code is shown but the community is absent from public discovery.
5. In a second account, join a public community by its ID from discovery and join the private community by invite code.
6. Refresh the page to confirm the session and active community persist; log out and confirm protected pages redirect to login.

Item and request workflows are intentionally deferred to a later stage.
