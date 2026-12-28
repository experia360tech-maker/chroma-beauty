# Chroma Beauty

Vite + React storefront for Chroma Beauty.

## Run locally

```sh
npm ci
npm run dev
```

Copy `.env.example` to `.env.local` and set `VITE_API_URL` to the marketplace API origin. The storefront calls `/api/v1` on that origin and does not load a local demo catalog.

## Publish on GitHub Pages

The `main` branch automatically builds and deploys to:

https://prernaingale501-bit.github.io/chroma-beauty/

The workflow is in `.github/workflows/deploy.yml`. It defaults to the supplied marketplace URL. Set this repository Actions variable under **Settings → Secrets and variables → Actions → Variables** to override it for another API:

- `VITE_API_URL` (for example `https://chroma-beauty-api.onrender.com`)

The API origin is public configuration. Never put API credentials, payment secrets, or private keys in a `VITE_*` variable. The frontend uses the API's bearer token only in memory.

On the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source if it is not already enabled. Each successful push to `main` redeploys the site.
