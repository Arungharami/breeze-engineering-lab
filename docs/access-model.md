# Access model

| Layer | Current state | Access |
|---|---|---|
| GitHub repository `Arungharami/breeze-engineering-lab` | Public | Anyone can read the code, docs and seed data |
| Vercel project `breeze-engineering-lab` | Production from `main`; previews from branches | Production is public; previews need Vercel login (Deployment Protection). Static pages only, no user data |
| Workspace data | Browser local storage | Only the browser profile on the device where it was entered |
| Exports (JSON, CSV, Markdown, PDF) | Local files | Whoever the files are shared with |

## Public and confidential separation

The Data & privacy page offers a **public-safe copy** that redacts official requirement details, competition notes, diary evidence and gate evidence (`lib/privacy.ts`). It is a safety net: review any export before sharing.

A design for authenticated, shared storage is in [architecture-proposal-auth.md](architecture-proposal-auth.md). It is not implemented and needs the owner's authorisation.

## What must never be committed

Official brief, NDA, entry agreement (signed or not), application records, personal data, credentials, API tokens, Vercel or GitHub tokens. `.gitignore` blocks `.env*`, `private/` and `confidential/`. These patterns are a safety net, not a guarantee. Check `git status` before every commit.

## Different properties of each store

- **Private Git repository:** controlled by GitHub account permissions; data is versioned and copied to every clone. Deleting a file does not remove it from history.
- **Browser local storage:** never leaves the device unless exported, but has no backup, no sync, and is readable by anyone using that browser profile. It is cleared with site data.
- **Vercel deployment:** anything in the build is downloadable by anyone who can reach the URL, unless Deployment Protection is on.

## Before hosting confidential data

1. Make the repository private, or keep confidential data out of it.
2. Enable Vercel Authentication (Deployment Protection) for **all** deployments, including production. Confirm that an anonymous request is redirected to the Vercel login page. Plan limits apply; Password Protection and Trusted IPs are alternatives on eligible plans.
3. Add server-side storage only behind authentication, and document who has access.

## Competition terms (public rules, checked 2026-12-06)

Work made for the competition is handed over to ThermaLabs when the entry agreement is signed. The rules also say designs can be shared with other teams. The entry agreement takes precedence over the plain-language rules. Read it before publishing design content publicly. This note is not legal advice.
