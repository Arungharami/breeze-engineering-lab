# Proposal: authenticated, shared workspace storage

**Status: proposal only. Not implemented.** Today all data stays in one browser. This note describes what would be needed for teammates to share a workspace, so the owner can decide. Nothing here may be enabled without the owner's authorisation and a review of the competition entry agreement.

## Why it might be needed

- A team of up to 8 may need one shared set of requirements, risks and diary entries.
- Browser storage has no backup and no sync.

## Constraints

- Official brief targets are confidential under the NDA. Any server that stores them must authenticate every request and must not be reachable from the public repository's preview or production URLs without login.
- The repository is public. No secrets in code. Configuration goes in Vercel environment variables.
- Simulated and calculated evidence must keep its label when stored.

## Option A (recommended first step): private repo + protected deployment, still browser storage

1. Move to a private repository.
2. Enable Vercel Authentication for all deployments, including production.
3. Share workspaces as JSON files through a private channel.

Lowest risk. No new data store. It does not give live sync.

## Option B: authenticated server store

| Part | Choice to decide |
|---|---|
| Identity | GitHub or email sign-in through an auth provider; allow-list of team members |
| Store | A managed Postgres or key-value store in the same region; one row per workspace, JSON document with `schemaVersion` |
| API | Next.js route handlers; every handler checks the session and the allow-list |
| Concurrency | Optimistic: compare `updatedAt` on save, reject stale writes and show a merge prompt |
| Validation | Reuse `validateWorkspace` and `migrateToLatest` on the server for every write |
| Audit | Append-only change log (who, when, which collection) |
| Backups | Daily export kept in private storage |
| Privacy | `redactForPublic` used for any export or share link that leaves the team |

Risks: data breach of confidential targets, access by non-team members, cost and plan limits, and the agreement's IP terms. Each needs a decision from the owner before any implementation.

## Decision needed from the owner

1. Is shared storage needed at all, or is Option A enough?
2. If Option B: which identity provider and store, and who is on the allow-list?
3. Has the entry agreement been checked for limits on storing or sharing competition material?
