# TabVault Cloudflare Worker License Proxy

Lightweight $0-cost Cloudflare Worker proxy (aligned with `x-vault`) that keeps your **Creem API Key** strictly server-side while allowing the TabVault Chrome/Edge extension to activate, validate, and deactivate Pro lifetime license keys.

## Deploy in 3 Commands

```powershell
cd workers/license-proxy

# 1. Fill CREEM_PRODUCT_ID in wrangler.toml (from Creem Dashboard -> TabVault Pro)
# 2. Deploy Worker (outputs your https://tab-vault-license-proxy.<subdomain>.workers.dev URL)
npx wrangler deploy

# 3. Store your Creem API Key securely in Cloudflare Secrets
npx wrangler secret put CREEM_API_KEY
```

## Verify Health

```powershell
Invoke-RestMethod "https://tab-vault-license-proxy.<your-subdomain>.workers.dev/health"
```
