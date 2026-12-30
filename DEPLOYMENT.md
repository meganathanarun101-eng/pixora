# Deploy Pixora to Vercel

The original Streamlit interface and FastAPI backend are still in the repository.
The Vercel app is the Next.js project in `web/`.

## Required Vercel setup

1. Push the repository to GitHub.
2. In Vercel, import the Pixora repository.
3. In project setup/settings, set **Root Directory** to `web` and keep the
   framework as **Next.js**.
4. Create a Neon Postgres database and set `DATABASE_URL` in Vercel's
   Production environment. Use the pooled connection string and require SSL.
5. In Vercel Storage, create a Blob store and add its `BLOB_READ_WRITE_TOKEN`
   to the project's Production environment.
6. Add these server-only Production environment variables:
   - `SESSION_SECRET`: a randomly generated secret (at least 32 random bytes).
   - `FAST2SMS_API_KEY`: a newly rotated Fast2SMS key. Never reuse a key shared
     in chat or committed to source control.
   - `ADMIN_MOBILES`: comma-separated 10-digit mobile numbers allowed to
     request admin OTPs.
7. Leave `DEMO_OTP_ENABLED` unset or set to `false` in Production. For an
   isolated Vercel Preview deployment only, demo OTP can be enabled by setting
   `DEMO_OTP_ENABLED=true` and `DEMO_MOBILES` to comma-separated test numbers
   under the **Preview** environment scope. Do not enable this on Production;
   preview OTPs are returned to the browser for those allowlisted test numbers.
8. Deploy. The database tables and starter products are initialized on the
   first API request.

Generate a session secret locally in PowerShell without printing any existing
credentials:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value directly into Vercel's Environment Variables page;
do not commit it or send it in chat. After changing environment variables,
redeploy so the deployment picks them up.

## Local development

Copy `web/.env.example` to `web/.env.local`, fill in a Neon database URL and
session secret, then run:

```powershell
cd web
npm install
npm run dev
```

To use the local demo OTP instead of an SMS provider, set
`DEMO_OTP_ENABLED=true`, add your test number to `DEMO_MOBILES`, and leave
`FAST2SMS_API_KEY` blank in `.env.local`.

## Data migration note

This deployment creates a new Neon database and seeds the starter products.
It does not automatically migrate records from the local `pixora.db` SQLite
file or media from the local `uploads/` folder. Export/import existing user,
order, review, product, and media data separately before production use if it
needs to be retained.

## Current payment limitations

VIP and admin subscription pages are informational only. Payment processing
and verified subscription activation are not connected; do not mark a payment
as complete based on a client-side action.