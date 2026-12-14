# ESMAIRO Hub license, checkout, and contact Worker

This Worker serves license activation, manual license issuing, Persian purchase requests, feedback email, and USDT checkout. It uses the D1 database bound as `DB`. The shared renderer is used by both the Windows Hub and Android Hub app.

## Initial prices

Prices are editable in `src/index.js` (`PLANS`) and `renderer/app.js` (`PLAN_META`):

| Term | Persian UI | English/Arabic UI |
|---|---:|---:|
| 1 month | 300,000 toman | 3 USDT |
| 3 months | 800,000 toman | 8 USDT |
| 12 months | 2,800,000 toman | 28 USDT |

These are starter prices, not a live currency conversion. Persian users submit a fixed purchase request by email; payment is arranged manually. English and Arabic users use the NOWPayments USDT checkout. Lifetime access is not offered.

## Existing Cloudflare setup

The production Worker name is `esmairo-hub-license`; D1 binding name is `DB`, and the database is `esmairo-hub-licenses`. The app's default API URL is `https://esmairo-hub-license.pocof5-2302.workers.dev`.

For an existing D1 database, run the contents of `migrations/001_sales_and_subscription.sql` **once** in its Cloudflare D1 Console before deploying the updated Worker. It adds the pending/active license state, checkout orders, and email rate-limit tables. Do not re-run the `ALTER TABLE` statement after it succeeds.

To update the Worker without local developer tools: open Cloudflare Dashboard → Workers & Pages → `esmairo-hub-license` → Edit code; replace the editor contents with `src/index.js` from this repository, then Save and deploy. Existing binding `DB` and `ADMIN_TOKEN` should remain configured.

## Required Worker secrets

Keep all values in Cloudflare **Settings → Variables and Secrets**; never add them to the app or GitHub.

- `ADMIN_TOKEN`: current admin bearer token. Used by the browser license admin page at `/admin`.
- `LICENSE_SIGNING_SECRET`: a new random secret (at least 32 random bytes). Used to derive the paid order's license code without storing plaintext codes in D1.
- `NOWPAYMENTS_API_KEY`: the merchant API key from NOWPayments.
- `NOWPAYMENTS_IPN_SECRET`: the matching IPN/webhook secret from NOWPayments.
- `MAIL_SCRIPT_URL`: deployed Google Apps Script Web App URL ending in `/exec`.
- `MAIL_SHARED_SECRET`: random shared secret, also stored in Apps Script Script Properties.

After changing secrets, save/deploy if the dashboard asks. The Worker creates NOWPayments invoices for USDT on the TRC20 network, verifies signed `finished` notifications, grants the selected number of calendar months, and lets the app retrieve and activate the code on the device that started checkout. The customer returns to the app and taps **Check payment** after the hosted payment completes. Configure the receiving/payout wallet in the NOWPayments account; payments are processed by that service, not sent directly from Cloudflare to a wallet.

## Email relay using the owner's Gmail account

The recipient address is deliberately **not** in the app or Worker source. `email-sender/Code.gs` is a Google Apps Script relay; it gets the private recipient from Script Properties and sends the fixed purchase email or feedback email using the owner's Gmail account.

1. While signed into the intended Gmail account, create a project at `script.google.com` and paste `email-sender/Code.gs` into `Code.gs`.
2. In **Project Settings → Script Properties**, add `MAIL_TO` (the owner's private inbox) and `MAIL_SHARED_SECRET` (a random secret).
3. Deploy as **Web app**, execute as the owner, and allow access to **Anyone**. The secret check in `doPost` prevents untrusted callers from sending mail. Authorize Gmail sending when Google prompts.
4. Copy the web app `/exec` URL into Cloudflare secret `MAIL_SCRIPT_URL`; set the same `MAIL_SHARED_SECRET` as a Cloudflare secret.

The Persian purchase endpoint accepts only an email and a plan ID; subject/body and recipient are created server-side. Each normalized email can send one request per 24 hours. Feedback accepts an email and message; it is rate-limited per email. Neither endpoint returns or exposes the destination inbox.

## ESMAIRO Hub Admin app and manual Toman orders

`apps/admin-desktop` and `apps/admin-mobile` are the separate **ESMAIRO Hub Admin** companion apps. They load this Worker’s `/admin` panel and are not the old Party Admin service. The Admin panel can issue, list, and revoke licenses. It keeps the admin token in memory for the current session only.

Persian users submit a purchase request. After arranging card payment manually, open the dedicated ESMAIRO Hub Admin app (or `https://esmairo-hub-license.pocof5-2302.workers.dev/admin` in a browser), enter `ADMIN_TOKEN`, select the term, and issue a code. The raw code is displayed once; copy it and send it privately to the buyer. No PowerShell, Git, or Node.js is needed on the owner's computer.

## API overview

- `GET /health` — public health check.
- `GET /v1/plans?language=fa|en|ar` — localized prices.
- `POST /v1/activate` — verify a license and bind a device.
- `POST /v1/purchase-request` — Persian purchase request; rate-limited per email for 24 hours.
- `POST /v1/feedback` — feedback relay.
- `POST /v1/checkout` — create an English/Arabic USDT invoice.
- `POST /v1/payments/nowpayments/ipn` — signed NOWPayments status callback.
- `POST /v1/checkout/status` — verify a private order token and retrieve/activate its code after payment.
- `/admin` — browser page for manually issuing licenses; API routes beneath `/admin/` require the bearer token.

Payment automation remains inactive until NOWPayments credentials and the email relay URL/shared secret are configured. Never send admin, payment, or mail secrets in chat.
