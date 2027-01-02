# Partner Portal — partners.estimateconsultants.com

The portal for firms that work with Estimate Consultants (law offices that handle property damage themselves, injury
firms, and any other partner). Each person signs in with their own email: they type it, we email a 6-digit code (10 minutes,
one use), and they enter it (paste works; phones offer the code from the email). "Sign in with Google" shows under the form as
a second way in only once the office app has a Google client id set; without one, Google's script is never loaded. In one place the firm sees every client vehicle it added or sent us:

- add a vehicle (service, VIN, mileage, ZIP; the insurer's value is optional) — it becomes a real file in our office app;
- the MarketTrue Market Value from our tool, which starts by itself when the vehicle is added (a 0–100 gauge while it runs);
  diminished value figures and the estimated appraisal clause settlement when the file has them; all values before sales
  tax, title and fees;
- order the Valuation Report or the certified appraisal (the same options the client's claim page offers), and pay by card;
- where each file stands (the office app's real steps), documents still needed with uploads, finished documents to download;
- notes between the firm and our office (never shown to the client);
- a small photo of each vehicle in the list and on its page: the vehicle's own photo if the client or firm sent one, else a
  matching listing's photo from the MarketTrue run (same year, make, model and trim; marked "Similar vehicle"), else a plain
  outline. Photos come through the office app with the same access checks; the page draws the small picture once and the
  office keeps it;
- the client's own link to the vehicle's claim page, copied or emailed (the email is shown before it is sent);
- Check a value: the website's three tools (car value and total loss, diminished value, motorcycle), with the firm's code;
- Website tools: each tool's copy-and-paste code with the firm's code, and a live preview;
- Team: the firm's admin adds and turns off people;
- Office view (our own Google accounts): every firm, every firm vehicle, add a firm, put a file under a firm.

Signed-out visitors see a demo under the sign-in (the law firm emails link here): the live diminished value tool with no firm
code, the one-page sample report (`assets/sample-report.pdf` and its picture, made-up example, drawn by the office app's
`lib/law-sample.js`), and what a firm gets.

The firm code only links clients and files to the firm. There is no discount, referral payout or donation.

## How it is built

- This repository is the page only: `index.html`, `assets/app.js`, `assets/lib.js`, `assets/style.css` (the website's
  current light look: the faded car photo behind every page and the photo band on top, both the website's own files loaded
  from www.estimateconsultants.com/images). No build step.
- The server is the office app (`office` repo): `lib/partner.js` (the rules), `lib/db-firms.js` (firms, people, sessions,
  which files are a firm's, notes), `lib/routes-partner.js` (`/api/partner`). `vercel.json` here rewrites `/api/partner` to
  `https://office.estimateconsultants.com/api/partner`, so the page never calls another site. A firm's vehicles are
  ordinary office files: Kevin sees each new vehicle, note and upload on Home (Needs you) and by email, as he does for the
  client portal.

## Run it locally

From the office repo: `PARTNERS_DIR=/path/to/partners-site node dev/partner-dev.js`, then open http://127.0.0.1:8790/.
The local server has a made-up firm and vehicles and test sign-in buttons (no Google). Sign-in codes are printed in its terminal
and the newest code email is at http://127.0.0.1:8790/dev/mail. Start it with `PARTNER_GOOGLE_CLIENT_ID=<any id ending
.apps.googleusercontent.com>` to see the page with the Google button under the form. Add `DEV_PHOTOS=/folder` with
`own.jpg` and `listing.jpg` in it to see vehicle photos (without it the vehicles show the outline).

Tests (the page's helpers): `node --test tests/*.test.js`. The server's tests are in the office repo (`tests/partner.test.js`).

## Settings Kevin makes (once, when adding Google as the second way in)

Nothing is needed for the emailed code (it is sent from the office app's connected Google account, like the client portal's codes).

1. Office app's Vercel project, Environment Variables: `PARTNER_GOOGLE_CLIENT_ID` = the OAuth client id to use for this
   site (the client portal's id works; without it, `PORTAL_GOOGLE_CLIENT_ID` is used).
2. Google Cloud console → APIs & Services → Credentials → that OAuth 2.0 client → Authorized JavaScript origins → add
   `https://partners.estimateconsultants.com` → Save. (Vercel preview addresses can't be added to Google, so Google
   sign-in works on the live address only.)

- The certified copy is part of a firm's $299 diminished value appraisal, at no extra charge (Kevin, Dec 30 2026, 10:46 PM: "I want it to be part of the purchase"): said on the order box and, once paid, on the vehicle's page (`orders.certify`, office lib/firm-certify.js). Nothing to press. Not in Massachusetts. The office must be released first.
- Website tools leads with one box holding every tool (which tools, color, heading, and one Copy button: Kevin, 11:20 PM, "simpler"; blue unless the firm picks its own; the choices are remembered in that browser and are all in the code they paste). "Visitors" lists who used it (`pt_leads`). The office and the main site must be released first.
- The start page (Kevin, Jan 1 2027, 9:56 PM: "We need to draw inspiration from that page for our other pages and our apps"): the client portal's start page for firms: one deep green stage, the headline, our cut-out car (`assets/stage-camry22-*.webp`, Toyota Camry, Wikimedia Commons, CC0) and the way in; what a firm gets is on the light part under it, the demo after that. The last block of `assets/style.css`. The signed-in pages are unchanged.
