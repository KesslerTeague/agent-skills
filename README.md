# Agent Skills

A portable suite of reusable AI agent skills following the open **Agent Skills (`SKILL.md`)** standard. Designed to work seamlessly across **Antigravity**, **Freebuff**, Claude Code, Cursor, Codex, and Gemini CLI.

## Repository Structure

```text
agent-skills/
├── .agents/
│   └── skills/               # Live skills (auto-discovered by Antigravity, Freebuff, etc.)
│       └── <skill-name>/
│           ├── SKILL.md      # Required: YAML frontmatter (name, description) + instructions
│           ├── references/   # Optional: Detailed docs loaded on demand
│           ├── scripts/      # Optional: Helper scripts
│           └── assets/       # Optional: Templates or static files
├── templates/
│   └── skill-template/       # Copy this folder into .agents/skills/<name>/ to start a new skill
├── AGENTS.md                 # Authoring guidelines for agents working in this repo
└── README.md
```

## Creating a New Skill

1. Copy `templates/skill-template/` to `.agents/skills/<your-skill-name>/`.
2. Update `SKILL.md`:
   - `name`: lowercase letters, numbers, and hyphens only (max 64 chars), matching the folder name.
   - `description`: clear third-person summary of **what** the skill does and **when** to trigger it (max 1024 chars).
   - Keep instructions tool-agnostic so they work across Antigravity, Freebuff, and other harnesses.
3. Commit and push your changes to GitHub.

## Harness Integration

### Antigravity (Already Wired)

Registered globally via `~/.gemini/config/skills.json`, pointing to:

```text
~/.gemini/antigravity/scratch/agent-skills/.agents/skills
```

Any skill placed in `.agents/skills/` is available automatically in Antigravity without copying files.

### Freebuff

- **Via GitHub:** Push this repo to GitHub, then connect/import it in Freebuff (Freebuff automatically recognizes `.agents/skills/<skill-name>/SKILL.md`, and skills can be invoked via `/<skill-name>` or conversational matching).
- **Via Upload / Local:** Upload individual `SKILL.md` files in Freebuff **Settings → Skills**, or open/sync this repository locally.

### Other Harnesses (Claude Code, Cursor, Codex, etc.)

Symlink (or copy) `.agents/skills/<skill-name>` into the target harness's skills directory (for example, `~/.claude/skills/`, `~/.cursor/skills/`, or `~/.agents/skills/`).

## Connecting to GitHub

After creating an empty repository on GitHub (do **not** initialize with a README or `.gitignore`), run:

```powershell
git remote add origin https://github.com/<your-username>/agent-skills.git
git push -u origin main
```
