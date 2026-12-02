# Customer news portals

The same application image runs each portal. Each customer gets their own Supabase project for authentication, news, settings and uploaded media. Caddy routes exact hostnames to individual containers, which listen on loopback and reject unconfigured hosts.

## Add a customer

1. Create a fresh Supabase project. In its SQL Editor, apply the files in `supabase/migrations/` in filename order (or link the CLI to the customer project and run `supabase db push`). Use the migrations only for the customer project. The seed files contain sample portal data.
2. In Supabase Authentication, set **Site URL** to the customer's HTTPS origin and allow its exact `/reset-password` URL. Configure email delivery for auth emails and turn off public signups. Create a confirmed user for the customer, then assign their UUID the portal admin role:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('CUSTOMER_USER_UUID', 'admin')
   on conflict (user_id, role) do nothing;
   ```

3. Build the image at the repository root. Reuse it for subsequent customers.

   ```sh
   docker build -f deploy/customer-portal/Dockerfile -t news-portal:local .
   ```

4. Create an environment file outside the repo for this customer. Use a distinct local port and Compose project name for each portal.

   ```dotenv
   PORTAL_ORIGIN=https://news.customer-a.example
   VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
   PORTAL_LOCAL_PORT=8101
   PORTAL_IMAGE=news-portal:local
   ```

   Start the container from the repository root:

   ```sh
   docker compose --env-file /etc/news-portals/customer-a.env \
     -f deploy/customer-portal/compose.yaml -p news-customer-a up -d
   ```

5. Point the customer's domain to the Caddy host and add an exact hostname block using [Caddyfile.example](Caddyfile.example) as a template. With ports 80 and 443 reachable, validate and reload Caddy. The customer signs in at `https://news.customer-a.example/admin` and sets their portal name, tagline, logo URL and colour under **Settings**.
6. Create a draft, check that it is absent from the public site and RSS, then publish it and verify the listing and article page. Repeat on a second portal with the same slug and different content to verify isolation. Check that a regular authenticated account cannot edit posts, branding or roles.

Customer sites support draft/edit/publish/unpublish, media upload, image ads, YouTube Live and RSS. Provisioning is operator-managed. Subscription billing, self-serve domain connection, scheduled publishing and external publishing integrations are outside this release.
