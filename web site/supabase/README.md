# BATTLE cloud database

This folder contains the Supabase/Postgres schema and the catalog seed file.
The schema creates the public game catalog plus profiles, per-user favorites,
and per-user Telegram/WhatsApp order request records. Row Level Security keeps
each user's profile, favorites, and order requests private to that user.

## Set up the project

1. Create a Supabase project.
2. In the SQL Editor, run `schema.sql`.
3. Run `seed.sql` to load the 200 BATTLE games.
4. Add the local site URL to Authentication → URL Configuration. For local use,
   serve the folder over HTTP (for example `http://localhost:8000`), not `file://`.
5. Enter the Project URL
   and the publishable key from Project Settings → API.

Only a publishable/anon key belongs in browser code. Never use the service-role
secret in the website.
