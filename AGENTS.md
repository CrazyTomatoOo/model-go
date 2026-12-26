# AGENTS.md

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for CrazyTomatoOo/model-go, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Multi-context layout: root `GLOSSARY-MAP.md` pointing at per-context glossaries under `docs/glossary/`. See `docs/agents/domain.md`.

### Frontend

Console app lives under `web/` (pnpm workspace, filter `@model-go/console`). See `web/README.md` for commands, layout map, and e2e seams before touching frontend code.
