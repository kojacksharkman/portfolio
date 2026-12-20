# Activate the private inbox

The portfolio and inbox shell build without credentials. The contact form requires the Vercel function in `api/messages.js`. Static Vite preview does not run that function. Visitors can still use the direct email link if verification or storage is unavailable.

## 1. Provision the owner

1. Create a dedicated project in [Supabase](https://supabase.com/dashboard). Run [inbox.sql](inbox.sql) once in the SQL Editor. The migration starts with no owner and refuses submissions until one is assigned.
2. In Authentication settings disable new user signups and anonymous sign-ins. Use **Users → Add user → Create new user** as an administrator to pre-create your own verified Google email, with a unique random password and auto-confirm enabled. Copy the user UUID. Disable the email login provider and all providers except Google. Supabase links the verified Google address to the existing user. Use Google two-step verification and protect the Supabase and Vercel administrator accounts too.
3. Replace the placeholder with that UUID and run this once in the SQL Editor.

```sql
insert into inbox_private.owner (user_id) values ('YOUR-USER-UUID');
```

The database permits one owner. It checks the owner UUID, linked Google identity, OAuth authentication and a live session less than one hour old on each read, update and delete. Keep Google as the only enabled OAuth provider. The browser cannot set or change ownership. A deleted user loses ownership. Project administrators and infrastructure providers remain trusted.

## 2. Connect Google and Cloudflare

1. In Supabase **Authentication → Providers → Google**, copy the callback URL. Configure a web OAuth client in [Google Cloud](https://console.cloud.google.com/auth/clients) with that exact authorized redirect URI. Add the production portfolio origin as an authorized JavaScript origin. For a Google app in testing, add only your account as a test user. Put the Google client ID and secret in Supabase. [Google provider guide](https://supabase.com/docs/guides/auth/social-login/auth-google)
2. In Supabase **Authentication → URL Configuration**, set the site URL to your production origin. Allow the exact callback to the inbox, e.g. `https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/inbox/`. Use the actual stable production domain for every step. Set JWT expiry to 3600 seconds or less. The inbox keeps the session in tab storage and signs out on expiry.
3. Create a **Managed** widget in [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) for the same hostname. Copy both keys.

## 3. Configure Vercel

Set these under **Project → Settings → Environment Variables → Production** before deploying. Use the Vercel repository integration so it deploys both the function and the static build. Keep secrets out of Git, screenshots, chat and all variables prefixed with VITE_.

| Name | Value |
| --- | --- |
| SUPABASE_URL | Project URL like https://PROJECT_REF.supabase.co without trailing slash |
| SUPABASE_PUBLISHABLE_KEY | Supabase publishable key starting with sb_publishable_ |
| SUPABASE_SECRET_KEY | Server secret starting with sb_secret_ from Supabase API Keys |
| TURNSTILE_SITE_KEY | Public widget site key |
| TURNSTILE_SECRET_KEY | Private widget secret |
| PORTFOLIO_HOST | Production hostname only, e.g. portfolio-eight-gamma-tvjx8ra1qv.vercel.app |

## 4. Check the live deployment

- Open `/inbox/` in a private window. Confirm the page shows a login and no message content. Sign in with Google as the owner.
- Submit a test message in Contact. Refresh the inbox and check the name, reply address and body. Test read, star, archive, restore, delete and sign out. Check that Back after sign-out reveals no messages.
- Submissions use Turnstile and a five-message quota per IP per 15 minutes. Quotas store keyed hashes, with expired entries removed at the next submission. The app does not log message bodies. Reply opens an email draft. The direct email fallback requires a separate visitor action.

## Retention

Messages stay until deleted. To choose automatic retention, enable Supabase Cron and replace DAYS with your chosen positive number of days before running the following as project administrator. This deletes even starred and archived messages. Provider backups follow separate retention rules.

```sql
select cron.schedule('inbox-retention', '0 3 * * *',
  $$delete from public.portfolio_messages where created_at < now() - interval 'DAYS days'$$);
```
