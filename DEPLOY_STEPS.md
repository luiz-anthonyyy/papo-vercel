# PaPo! Vercel Deployment

This package preserves the design of the uploaded `PaPo-Website-FINAL` and its existing register/list/notification UI. A CSV export link was restored. The cloud site does NOT communicate directly with the Arduino; sync remains manual via PARCELS.CSV and the microSD uploader.

## Step 1 — Set up Supabase storage
1. Create/open a Supabase project at https://supabase.com/dashboard.
2. Open SQL Editor, paste `supabase_setup.sql`, and run it once.
3. Open Project Settings → API Keys. Copy the project URL and **service role key** (server secret; never paste into frontend files or GitHub).

## Step 2 — Push website to a NEW GitHub repository
1. Extract this folder and open it in VS Code.
2. In terminal run: `npm install` to generate package-lock.json, then `git init`, `git add .`, `git commit -m "PaPo Vercel deployment"`.
3. Create a NEW private repository on GitHub and push the files. Never commit `.env`.

## Step 3 — Deploy through Vercel
1. Visit https://vercel.com/new and import the GitHub repository.
2. Framework: Other/Express auto detection. Project Root: repository root.
3. Add environment variables:
   - `SUPABASE_URL` (your Supabase project URL)
   - `SUPABASE_SERVICE_ROLE_KEY` (your server-only Supabase key)
   - `PAPO_SITE_USER` (e.g. papo)
   - `PAPO_SITE_PASSWORD` (strong password for private demo)
4. Click Deploy. Do not configure SERIAL_PORT on Vercel.

## Step 4 — Test
- Visit the Vercel URL; authenticate with the site password if configured.
- Register a fictional parcel, verify it appears in Recent Parcels.
- Click Export CSV. Confirm it downloads PARCELS.CSV with header `tracking,amount,status`.
- To run on Arduino, transfer this CSV to your microSD using your separate one-time Arduino uploader; then restore the working PaPo Arduino sketch.

## Notes
- Vercel cannot access the Arduino's local COM port or directly update the Arduino microSD.
- Site records are saved in Supabase. The original local `data/parcels.json` is not imported automatically.
- Completion notifications cannot automatically update from Arduino until a separate connected bridge is built.
- The website form is protected only if you set `PAPO_SITE_PASSWORD`; configure one for public deployment. The supplied SQL uses row-level security with no anonymous database access.
- Do not expose the Supabase service role key in frontend code or commit it to GitHub.
