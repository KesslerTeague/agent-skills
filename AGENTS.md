# Authoring Guidelines for Agent Skills

This repository is a portable library of Agent Skills used across **Antigravity**, **Freebuff**, and other compatible agent harnesses.

## Project Setup & Workflow
- **GitHub remote:** `https://github.com/KesslerTeague/agent-skills` (private, default branch `main`).
- **Antigravity wiring:** `~/.gemini/config/skills.json` points directly to this repo's `.agents/skills/` directory, so any skill created or edited here is immediately live across all Antigravity workspaces without copying files.
- **Freebuff usage:** Skills in `.agents/skills/<skill-name>/SKILL.md` can be imported from GitHub or uploaded in Freebuff **Settings → Skills**, and invoked via `/<skill-name>` or conversational matching.
- **Git workflow:** After creating or updating a skill, offer to commit and push changes to `origin/main` so they stay synced for Freebuff and other machines.

When creating or editing a skill in this repository, follow these rules:

## 1. Directory & Naming Conventions
- Place every live skill at `.agents/skills/<skill-name>/SKILL.md`.
- `<skill-name>` must use lowercase letters, numbers, and hyphens only (max 64 characters) and must exactly match the `name` field in `SKILL.md` frontmatter.
- Put optional supporting files inside the skill's folder using standard subdirectories:
  - `references/` for detailed documentation or specs (keeps `SKILL.md` concise via progressive disclosure).
  - `scripts/` for reusable executable helpers (prefer cross-platform Python or clearly labeled OS scripts).
  - `assets/` for templates, schemas, or static files.
- Always link supporting files with relative paths (e.g., `./references/guide.md`, `./scripts/run.py`).

## 2. `SKILL.md` Frontmatter
Start every `SKILL.md` with valid YAML frontmatter:

```yaml
---
name: my-skill-name
description: >-
  Clear, third-person summary of what the skill does and explicit trigger
  conditions stating when an agent should activate it.
metadata:
  version: "1.0"
---
```

- Keep `description` under 1024 characters and focus on **when** to use the skill (this is the primary trigger signal across Antigravity, Freebuff, and other harnesses).

## 3. Portability Rules
- Write tool-agnostic instructions: describe actions conceptually (e.g., "read the file", "run the test suite", "search the web") rather than hardcoding Antigravity-only or Freebuff-only internal tool names.
- If a step needs harness-specific behavior, clearly mark it as an optional note rather than a hard requirement.
- Avoid duplicating general knowledge the model already has; focus strictly on repeatable procedures, edge cases, constraints, and verification steps.
- Keep `templates/skill-template/` outside `.agents/skills/` so it is never auto-loaded as a live skill.
