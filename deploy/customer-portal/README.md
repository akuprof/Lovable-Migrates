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

3. Build the image once per release from the repository root:

   ```sh
   docker build -f deploy/customer-portal/Dockerfile -t news-portal:local .
   ```

4. Generate the customer environment and Caddy files together. Run this on the Caddy host with Node.js 24. Pick an unused local port.

   ```sh
   node deploy/customer-portal/configure.mjs \
     --dir /etc/news-portals/customers \
     --domain news.customer-a.example \
     --port 8101 \
     --supabase-url https://PROJECT_REF.supabase.co \
     --publishable-key sb_publishable_REPLACE_ME
   ```

   Run the Docker Compose command it prints. Add `import /etc/news-portals/customers/*/Caddyfile` to the main Caddyfile once to load the generated site blocks. For an existing portal with a hand-written site block, use one block per hostname.

5. Point the customer's domain to the Caddy host, make ports 80 and 443 reachable, then validate and reload Caddy. Give the customer their `/admin` link. Login opens the article form. They can edit branding under **தள அமைப்புகள்**.

6. Create a draft, check that it is absent from the public site and RSS, then publish it and verify the listing and article page. Repeat on a second portal with the same slug and different content to verify isolation. Check that a regular authenticated account cannot edit posts, branding or roles.

Customer sites support draft/edit/publish/unpublish, media upload, image ads, YouTube Live and RSS. Provisioning is operator-managed. Subscription billing, self-serve domain connection, scheduled publishing and external publishing integrations are outside this release.
