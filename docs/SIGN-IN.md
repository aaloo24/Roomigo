# Set up sign-in

All of this is done in dashboards. Never put the Google secret or an email password in this repository or in a chat.

## 1. Addresses (needed for everything)

Supabase, [Authentication, URL Configuration](https://supabase.com/dashboard/project/zzcjpdbnsnnqbtcabadz/auth/url-configuration):

- Site URL: `http://localhost:5173`
- Redirect URLs, Add URL: `http://localhost:5173/**`

When the app is deployed, change the Site URL to the public address and add that address, followed by `/**`, to the list too.

Email sign-in now works for the address that owns the Supabase account. The email has a link, not a code, until step 3 is done. Open the link in the same browser.

## 2. Google

1. In [Google Cloud](https://console.cloud.google.com/auth/overview), create a project and set up Google Auth Platform. Choose External users and enter the app name and your email.
2. Under Audience, add your own Google address as a test user.
3. Under Clients, create a client of type Web application:
   - Authorized JavaScript origins: `http://localhost:5173`
   - Authorized redirect URIs: `https://zzcjpdbnsnnqbtcabadz.supabase.co/auth/v1/callback`
4. In Supabase, [Authentication, Sign In / Providers](https://supabase.com/dashboard/project/zzcjpdbnsnnqbtcabadz/auth/providers), open Google, switch it on, paste the client ID and secret, and save.

When the app is deployed, add its public address to the authorized JavaScript origins too, and choose Publish app under Audience. The app asks Google only for the name, email and picture, so people don't have to be on the test user list. Google may check the name and logo before it shows them on its sign-in page.

The Google button appears on the sign-in page by itself once Google is switched on.

## 3. Codes by email, for everyone

This is also what makes the college or work badge work for addresses other than your own.

On the free plan, Supabase sends only to the project owner, and its email text can't be changed. Connecting your own email service lifts both limits.

Until there is a domain, a separate Gmail account for the product is enough, and free. Gmail stops a personal account at about 500 emails a day. The same address can be the contact address on the site (`VITE_CONTACT_EMAIL`).

1. In that Google account, switch on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification), then create an [app password](https://myaccount.google.com/apppasswords). It is 16 letters and is used only in the next step.
2. In Supabase, [Authentication, Emails, SMTP Settings](https://supabase.com/dashboard/project/zzcjpdbnsnnqbtcabadz/auth/smtp), switch on custom SMTP: sender email and username are the Gmail address, host `smtp.gmail.com`, port `465`, password is the app password.
3. In [Email Templates](https://supabase.com/dashboard/project/zzcjpdbnsnnqbtcabadz/auth/templates), open both "Confirm sign up" and "Magic link", and paste the text of `supabase/templates/sign-in.html` into each.
4. Send yourself a code from the sign-in page, and ask someone with another address to try it.

Supabase then allows 30 sign-in emails an hour in all. Raise it in [Rate Limits](https://supabase.com/dashboard/project/zzcjpdbnsnnqbtcabadz/auth/rate-limits) before announcing the app anywhere.
