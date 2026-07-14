# pgmitche.github.io

Personal CV site. Two views off the same data: a scroll-snapping career
timeline (`/`) and a printable résumé (`/#resume`).

## Editing content

All page content lives in **`resume.yaml`** — name, roles, education, projects.
Nothing else needs touching to update the CV; both views and the PDF render from it.

Per-company accent colours and logos are in `src/data/brands.ts`
(logo files in `public/logos/`).

## Commands

```sh
bun install
bun run dev         # local dev server
bun run build       # typecheck + production build to dist/
bun run export-pdf  # render #resume to <Name>-Resume.pdf via headless Chrome
```

## Deploys

- Push to `main` → GitHub Pages (`.github/workflows/deploy.yml`).
- Publish a **release** → CI renders the PDF and attaches it to the release
  (`.github/workflows/pdf-release.yml`).

Fonts (Inter, JetBrains Mono) are self-hosted in `public/fonts/` — latin subset,
no third-party request — so the site and the CI-rendered PDF use the same faces.
