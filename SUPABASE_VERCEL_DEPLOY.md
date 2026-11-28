# Deploying DPWH Infra-Watch PH on Supabase + Vercel (Two Separate Domains)

## 1. Set Up Supabase (Database, Auth, Storage, Realtime)
1. Create a free project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - Creates `citizens`, `officers`, and `complaints` tables with Row-Level Security (RLS) and immutability triggers.
   - Enables Supabase Realtime on `complaints`.
   - Creates the private `evidence` Storage bucket and Storage RLS policies.
3. (Optional) Under **Authentication → Providers**, enable **Google** if you also want one-click Google Sign-In alongside Email/Password.
4. Under **Project Settings → API**, copy your:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon public key** (`VITE_SUPABASE_ANON_KEY`)

## 2. Deploy Project #1 on Vercel — Citizen Field Reporter PWA
1. Push this repository to GitHub.
2. In Vercel, click **Add New → Project** and import the repository.
3. Name the project (e.g. `dpwh-citizen`) and add Environment Variables:
   - `VITE_APP_TARGET` = `citizen`
   - `VITE_SUPABASE_URL` = *(your Supabase Project URL)*
   - `VITE_SUPABASE_ANON_KEY` = *(your Supabase anon public key)*
4. Click **Deploy**. Your Citizen PWA will live at `https://dpwh-citizen.vercel.app` (or your custom domain like `report.yourdomain.gov.ph`).

## 3. Deploy Project #2 on Vercel — DPWH Office Monitor Console
1. In Vercel, click **Add New → Project** and import the **same** GitHub repository a second time.
2. Name the project (e.g. `dpwh-office`) and add Environment Variables:
   - `VITE_APP_TARGET` = `office`
   - `VITE_SUPABASE_URL` = *(the SAME Supabase Project URL)*
   - `VITE_SUPABASE_ANON_KEY` = *(the SAME Supabase anon public key)*
   - `VITE_ADMIN_EMAIL` = `xenned12@gmail.com` *(or your lead admin email matching `supabase/schema.sql`)*
3. Click **Deploy**. Your Office Console will live at `https://dpwh-office.vercel.app` (or your custom domain like `office.yourdomain.gov.ph`).

## 4. Configure Supabase Auth Redirect URLs
In **Supabase Dashboard → Authentication → URL Configuration**, add both Vercel domains to **Redirect URLs**:
- `https://dpwh-citizen.vercel.app/**`
- `https://dpwh-office.vercel.app/**`
