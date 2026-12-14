# ESMAIRO Hub license service (Cloudflare Worker + D1)

This Worker issues one-time, high-entropy license codes, stores only their SHA-256 hashes in D1, checks expiry/revocation, and limits the number of devices per license. The desktop and Android apps call `POST /v1/activate` over HTTPS. Premium access is never granted from imported app data.

> This is a practical first sales backend, not a substitute for a payment provider or a guarantee against a modified client. Payment collection is manual: issue a code only after confirming payment. Never put `ADMIN_TOKEN` in the app, repository, screenshots, or customer-facing instructions.

## Deploy it to your Cloudflare account

Requirements: a Cloudflare account with Workers and D1 enabled, Node.js 20+, and `npm`.

1. Open a terminal at this folder and authenticate Wrangler:
   ```sh
   npx wrangler login
   ```
2. Create the D1 database:
   ```sh
   npx wrangler d1 create esmairo-hub-licenses
   ```
   Copy the returned database UUID into `wrangler.toml`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
3. Create the tables in the remote database:
   ```sh
   npx wrangler d1 execute esmairo-hub-licenses --remote --file=./schema.sql
   ```
4. Create a long, private admin token locally, then add it as a Cloudflare Worker secret. Do not commit the token or put it in the app:
   ```sh
   openssl rand -hex 32
   npx wrangler secret put ADMIN_TOKEN
   ```
   Save the generated value in your password manager, then paste it only into Wrangler's secure prompt. You will need the same token for issuing/revoking codes. If OpenSSL isn't available, generate a random 32-byte token with a password manager.
5. Deploy:
   ```sh
   npx wrangler deploy
   ```
   Wrangler prints a URL like `https://esmairo-hub-license.<your-subdomain>.workers.dev`. Check it:
   ```sh
   curl https://esmairo-hub-license.<your-subdomain>.workers.dev/health
   ```
6. In ESMAIRO Hub, open **Settings → License**, paste that HTTPS Worker URL, enter a license code, and choose **Verify and activate**. Entering a code alone does not enable Premium.

Optional: attach a custom domain to the Worker in Cloudflare when you are ready to use a branded license URL. The app accepts any HTTPS Worker/custom-domain URL entered by the owner; it never needs your Cloudflare login credentials.

## Issue a license after payment

Use the Worker URL and the admin token from your own secure terminal. `expiresAt` may be omitted for a perpetual license; `maxDevices` defaults to one and is capped at 20. The raw code is shown only once—copy it immediately and deliver it privately to the paid customer.

PowerShell example:

```powershell
$base = 'https://esmairo-hub-license.<your-subdomain>.workers.dev'
$body = @{ customer = 'customer@example.com'; maxDevices = 1; expiresAt = '2027-12-13T00:00:00Z' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/admin/licenses" `
  -Headers @{ Authorization = "Bearer $env:HUB_ADMIN_TOKEN" } `
  -ContentType 'application/json' -Body $body
```

Set `$env:HUB_ADMIN_TOKEN` in that terminal from your password manager first. For a perpetual license, omit `expiresAt` from `$body`. Keep the resulting code in your own order records; the service deliberately cannot recover a lost raw code.

## Manage licenses

- List metadata (no raw license codes): `GET /admin/licenses`
- List a code's activated devices: `GET /admin/licenses/<license-id>/devices`
- Revoke a code immediately: `POST /admin/licenses/<license-id>/revoke`
- Remove a device activation to free a seat: `DELETE /admin/licenses/<license-id>/devices/<device-id>`

All admin routes require `Authorization: Bearer <ADMIN_TOKEN>`. The ID comes from the issue response/list response. Keep the admin token private.

## API expected by the app

- `POST /v1/activate` with `{ "license": "ESM-…", "deviceId": "…", "appId": "com.esmairo.hub" }`
- Success: `{ "ok": true, "plan": "premium", "expiresAt": null, "appId": "com.esmairo.hub" }`
- The service rejects invalid/revoked/expired codes, another app ID, and activations beyond the device limit.

Use Cloudflare's Worker logs and D1 dashboard for operations. There is no automatic checkout yet; connect a payment provider/webhook separately before promising automated purchases. Do not describe the current UI-only feature gates as tamper-proof DRM: client-side controls can be patched, so keep paid value in server-backed services where appropriate.
