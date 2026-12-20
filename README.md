# QP TEAM Portal

Static bilingual portal for QP TEAM Geometry Dash products.

## Deploy

1. Create `maxpapin2015/qpteam.github.io` as a public repository.
2. Push the contents of this project to the `main` branch.
3. Enable GitHub Pages with **GitHub Actions** as the source.
4. Run `.github/workflows/pages.yml`.
5. Run `./release.sh` after GitHub CLI authentication and repository creation.

The original `.geode` packages are stored in `originals/` and copied to `site/downloads/`. They are not modified or rebuilt.

## OAuth and admin

The included Cloudflare Worker is an implementation, not a simulated login. Configure secrets with Wrangler:

```bash
wrangler kv namespace create DATA_KV
wrangler secret put GITHUB_CLIENT_ID
wrangler secret put GITHUB_CLIENT_SECRET
wrangler secret put SESSION_SECRET
```

Set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `SESSION_SECRET` as Worker secrets. Add the OAuth callback URL:

```text
https://qpteam-admin.<account>.workers.dev/api/auth/callback
```

The server checks the authenticated GitHub login against `maxpapin2015` and never trusts browser-supplied identity.

## Product and release operations

Once the target repository and OAuth backend exist, run `release.sh` to create:

- QPBOT 1.2.0
- QPTOOL 0.7.0
- QPHACK 1.1.0
