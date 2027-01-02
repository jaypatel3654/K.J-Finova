# K.J Finova

A mobile-friendly budget planner with email/password sign-in and per-user Supabase storage. Open the sample dashboard to try the planner without storing any entries.

## Run

Serve the repository root with `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080. No build or dependency install is required. Run `node test.mjs` with Node 22+ for the local smoke tests using a simulated REST service.

## Hosting and sign-in

The static frontend consists of index.html and cloud.js. If hosting via GitHub Pages, publish from main at the repository root. Before onboarding users, set Supabase Authentication → URL Configuration → Site URL to the final HTTPS app address so confirmation links return there. Create an account with email and password, confirm the email if required, then sign in. The browser keeps a rotating Supabase refresh token for future visits. Sign out on shared devices. Clearing site data or revoking the session requires another sign-in. Use a dedicated origin in production because browser storage is shared with other apps on the same origin.

## Storage

The migration under supabase/migrations has already been applied to the connected Finova project. For an independent deployment, apply it to a new Supabase database and replace base and apiKey in cloud.js with that project's URL and publishable key. Never add a service-role key, database password, or user data to the repository.

The finova_budgets table holds one JSON document per authenticated owner. Row-level security limits access to the owner. Updates compare the last known revision, so an outdated device cannot silently overwrite a more recent save through the app. Use Refresh to fetch changes from another device. A failed save restores the last confirmed view. A budget has a 4 MB document limit. The app does not read or upload records from a previous browser-only installation. Do not enter card or banking credentials.
