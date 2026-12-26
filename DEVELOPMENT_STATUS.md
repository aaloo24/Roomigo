# Development status

Roomigo is built in small steps. Each step is tested by the owner before the next one starts.

## Step 1: landing page and waitlist (done)

- Landing page with live 3D, how it works, features with a sample card deck, questions, and the waitlist.
- Waitlist saved in Supabase with the visitor's city.
- Checks on GitHub for every pull request.

## Step 2: sign-in and profiles (ready for testing)

- Sign-in with Google or an emailed code. Sessions survive a refresh.
- Five setup steps that save as you go and can be finished on another device. Only for people aged 18 and over, with recorded consent.
- Profile page where every answer and the photo can be changed.
- Nobody can see another person's profile yet. That comes with step 3.

Left for later steps on purpose: account deletion, block and report, and the college or work email check (step 5), and "I found my roommate" (step 4).

## Before the public launch

- An email service for sign-in codes. Until then Supabase sends only to the owner's address, a few emails an hour, and with a link instead of a code.
- Google sign-in published, not in testing.
- The privacy page checked by a lawyer.

- Hero and profile pictures with clear rights.
- Bot protection on the waitlist form. Anyone can currently send made-up emails to it.
- A contact address and a full privacy page.
- Pre-render the landing page, so search engines get its text without running JavaScript.
- Measure the 3D on a real mid-range phone.
- Separate Supabase projects for development and production.

## Next: step 3, discover roommates

Not started. It begins when step 2 has been tested.
