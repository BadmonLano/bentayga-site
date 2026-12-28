# JOS Supabase setup

This folder holds the production schema for JOS Phone accounts on the static GitHub Pages site at https://josphone.com.

The frontend uses only the project URL and publishable key in `supabase-config.js`. Never put the `service_role` key in this repository or in any browser file.

## 1. Create a Supabase project

1. Open https://supabase.com and create a project.
2. In Authentication, keep the Email provider enabled.
3. Set the Site URL to `https://josphone.com`.
4. Add these Redirect URLs:
   - `https://josphone.com/account.html`
   - `https://josphone.com/admin.html`
   - `http://localhost:8080/account.html` (optional, for local checks)
   - `http://localhost:8080/admin.html` (optional, for local checks)

If you want people to sign in immediately after signup, you can turn off Confirm email in Authentication settings. If Confirm email stays on, the account page asks the person to check their inbox.

## 2. Run the schema

1. Open the SQL editor in the Supabase dashboard.
2. Paste the full contents of `supabase/schema.sql`.
3. Run the script. It is idempotent, so you can run it again after later edits.

The script creates:

- `public.profiles`, filled automatically by the `on_auth_user_created` trigger
- `public.jos_updates` for product announcements
- Row Level Security so regular users can read and update only their own profile, cannot change `role`, and can read only published updates
- `public.is_admin()`, used by RLS so only `role = 'admin'` can list every customer and manage updates

## 3. Public keys

`supabase-config.js` already contains the live josphone project URL and publishable key. Those values are public by design. If the project is rotated later, replace only those two fields:

```js
window.JOS_SUPABASE = {
  url: 'https://lhqbpyfmpcgspwzuluzv.supabase.co',
  anonKey: 'sb_publishable_...'
};
```

Commit and push. GitHub Pages will serve the new config. If the URL or key is missing, the account and admin pages show a setup notice and do not crash.

## 4. Promote Lano to admin

Sign up once at https://josphone.com/account.html with Lano's email, then run this in the SQL editor (replace the email):

```sql
update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
```

After that, signing in at https://josphone.com/admin.html opens the Management Portal. A regular user who opens that page is denied in the UI, and RLS still blocks customer lists and update writes.

## 5. What each page does

- `account.html`: public sign up, sign in, and the JOS Account / Early Access view
- `admin.html`: admin login and the Management Portal (customers, CSV export, product updates)

## Security notes

- The publishable key is public by design. RLS is the real access control.
- Regular users cannot escalate `role`. The update policy and `protect_profile_columns` trigger both block that.
- Unpublished updates stay hidden from regular users.
- CSV export runs in the admin browser from rows RLS already allowed that admin to read.
