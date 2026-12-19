#!/usr/bin/env node
/**
 * swarm-ctl.mjs — Portable, zero-dependency CLI for multi-agent swarm coordination.
 *
 * Manages an append-only shared message board (board.jsonl + auto-rendered BOARD.md),
 * member roster & states (working | waiting | paused | killed), @mention routing,
 * interaction graphs, and optional Git worktree isolation for parallel workers.
 *
 * Requires Node.js 18+. Uses only Node built-in modules.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const VALID_ROLES = new Set(["coordinator", "worker", "verifier", "monitor", "investigator"]);
const VALID_STATES = new Set(["working", "waiting", "paused", "killed"]);
const NAME_RE = /^[a-z0-9][a-z0-9_-]{0,23}$/;
const MENTION_RE = /(?:^|[^a-zA-Z0-9_])@([a-z0-9][a-z0-9_-]{0,23})/g;

class CliError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

function die(message, code = 1) {
  throw new CliError(message, code);
}

function nowIso() {
  return new Date().toISOString();
}

function slugify(input) {
  const slug = String(input || "swarm")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return slug || "swarm";
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

function sleepSync(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    // brief synchronous backoff for lock acquisition
  }
}

function withLock(dir, fn) {
  const lockPath = path.join(dir, ".lock");
  const maxAttempts = 80;
  let acquired = false;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const fd = fs.openSync(lockPath, "wx");
      fs.writeFileSync(fd, `${process.pid}\n${nowIso()}\n`, "utf8");
      fs.closeSync(fd);
      acquired = true;
      break;
    } catch (err) {
      if (err && err.code === "EEXIST") {
        // Recover stale lock older than 30s
        try {
          const stat = fs.statSync(lockPath);
          if (Date.now() - stat.mtimeMs > 30000) {
            fs.unlinkSync(lockPath);
            continue;
          }
        } catch {
          // lock disappeared; retry immediately
          continue;
        }
        sleepSync(Math.min(25 + attempt * 5, 150));
      } else {
        throw err;
      }
    }
  }
  if (!acquired) {
    die(`Timed out waiting for board lock at ${lockPath}`);
  }
  try {
    return fn();
  } finally {
    try {
      fs.unlinkSync(lockPath);
    } catch {
      // ignore
    }
  }
}

function runGit(args, cwd) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (err) {
    const stderr = err && err.stderr ? String(err.stderr).trim() : String(err);
    throw new Error(`git ${args.join(" ")} failed: ${stderr}`);
  }
}

function tryGit(args, cwd) {
  try {
    return runGit(args, cwd);
  } catch {
    return null;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, filePath);
}

function readPosts(dir) {
  const boardPath = path.join(dir, "board.jsonl");
  if (!fs.existsSync(boardPath)) return [];
  const raw = fs.readFileSync(boardPath, "utf8").trim();
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function resolveMentions(body, explicitTo, roster, { explicitOnly = false } = {}) {
  const members = Object.keys(roster.members || {});
  const resolvedRecipients = new Set();

  const addTag = (tag, allowUnknown) => {
    if (tag === "all") {
      resolvedRecipients.add("all");
    } else if (roster.members[tag]) {
      resolvedRecipients.add(tag);
    } else {
      const groupMatches = members.filter((m) => m.startsWith(`${tag}-`));
      if (groupMatches.length > 0) {
        for (const gm of groupMatches) resolvedRecipients.add(gm);
      } else if (allowUnknown) {
        resolvedRecipients.add(tag);
      }
    }
  };

  if (explicitTo) {
    for (const part of String(explicitTo).split(",")) {
      const cleaned = part.trim().replace(/^@/, "").toLowerCase();
      if (cleaned) addTag(cleaned, true);
    }
  }

  if (!explicitOnly) {
    let match;
    MENTION_RE.lastIndex = 0;
    while ((match = MENTION_RE.exec(body)) !== null) {
      addTag(match[1].toLowerCase(), false);
    }
  }

  return Array.from(resolvedRecipients);
}

function appendPostUnlocked(dir, meta, roster, { from, to, kind, body, senderState, explicitOnly = false }) {
  const posts = readPosts(dir);
  const nextId = posts.length > 0 ? posts[posts.length - 1].id + 1 : 1;
  const recipients = resolveMentions(body, to, roster, { explicitOnly });
  const ts = nowIso();
  const post = {
    id: nextId,
    ts,
    from,
    to: recipients,
    kind: kind || "update",
    body: body.trim(),
  };

  fs.appendFileSync(path.join(dir, "board.jsonl"), JSON.stringify(post) + "\n", "utf8");

  if (roster.members[from]) {
    roster.members[from].last_post_id = nextId;
    roster.members[from].last_post_at = ts;
    roster.members[from].pending_wakeup = false;
    if (senderState) {
      roster.members[from].state = senderState;
    }
  }

  for (const [name, member] of Object.entries(roster.members)) {
    if (name === from || member.state === "killed") continue;
    if (recipients.includes("all") || recipients.includes(name)) {
      member.unread_mentions = (member.unread_mentions || 0) + 1;
      member.last_mentioned_post = nextId;
      if (member.state === "waiting" && kind !== "done") {
        member.pending_wakeup = true;
      }
    }
  }

  meta.updated_at = ts;
  meta.post_count = nextId;
  writeJsonAtomic(path.join(dir, "meta.json"), meta);
  writeJsonAtomic(path.join(dir, "roster.json"), roster);
  renderBoardMarkdownUnlocked(dir, meta, roster, [...posts, post]);
  return post;
}

function renderBoardMarkdownUnlocked(dir, meta, roster, posts) {
  const lines = [];
  lines.push(`# Swarm Board: ${meta.title}`);
  lines.push("");
  lines.push(`- **Swarm ID:** \`${meta.id}\``);
  lines.push(`- **Status:** \`${meta.status}\``);
  lines.push(`- **Created:** ${meta.created_at}`);
  lines.push(`- **Posts:** ${posts.length}`);
  if (meta.goal) {
    lines.push(`- **Goal:** ${meta.goal}`);
  }
  lines.push("");
  lines.push("## Roster");
  lines.push("");
  lines.push("| Member | Role | State | Model | Workspace | Owns | Last Post | Wakeup |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");

  const order = ["coordinator", ...Object.keys(roster.members).filter((k) => k !== "coordinator")];
  for (const name of order) {
    const m = roster.members[name];
    if (!m) continue;
    const ws = m.worktree_path ? `worktree (\`${m.branch}\`)` : m.workspace || "shared";
    const owns = m.owns ? m.owns.replace(/\|/g, "\\|") : "-";
    const lastPost = m.last_post_id ? `#${m.last_post_id}` : "-";
    const wake = m.pending_wakeup ? `YES (${m.unread_mentions || 1})` : "-";
    lines.push(
      `| \`@${name}\` | ${m.role} | \`${m.state}\` | ${m.model || "default"} | ${ws} | ${owns} | ${lastPost} | ${wake} |`
    );
  }

  lines.push("");
  lines.push("## Message Board");
  lines.push("");
  if (posts.length === 0) {
    lines.push("_No posts yet._");
  } else {
    for (const p of posts) {
      const toStr = p.to && p.to.length > 0 ? p.to.map((r) => `@${r}`).join(", ") : "(board)";
      lines.push(`### #${p.id} | \`@${p.from}\` -> ${toStr} | \`${p.kind}\` | ${p.ts}`);
      lines.push("");
      lines.push(p.body);
      lines.push("");
    }
  }

  const mdPath = path.join(dir, "BOARD.md");
  const tmp = `${mdPath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, lines.join("\n"), "utf8");
  fs.renameSync(tmp, mdPath);
}

function ensureSwarmDir(flags) {
  const dir = flags.dir;
  if (!dir) die("Missing required --dir <swarm-dir>");
  const resolved = path.resolve(dir);
  if (!fs.existsSync(path.join(resolved, "meta.json"))) {
    die(`Not an initialized swarm directory: ${resolved}`);
  }
  return resolved;
}

function ensureGitExclude(repoRoot) {
  try {
    const gitDirRaw = tryGit(["rev-parse", "--git-common-dir"], repoRoot);
    if (!gitDirRaw) return false;
    const gitDir = path.resolve(repoRoot, gitDirRaw);
    const excludePath = path.join(gitDir, "info", "exclude");
    fs.mkdirSync(path.dirname(excludePath), { recursive: true });
    const existing = fs.existsSync(excludePath) ? fs.readFileSync(excludePath, "utf8") : "";
    const lines = existing.split(/\r?\n/).map((l) => l.trim());
    if (!lines.includes(".swarm/") && !lines.includes(".swarm")) {
      const prefix = existing.length > 0 && !existing.endsWith("\n") ? "\n" : "";
      fs.appendFileSync(excludePath, `${prefix}# Portable agent-swarm runtime state\n.swarm/\n`, "utf8");
      return true;
    }
  } catch {
    // non-fatal
  }
  return false;
}

function validateWorkerName(name) {
  if (!NAME_RE.test(name)) {
    die(
      `Invalid member name "${name}". Must match ^[a-z0-9][a-z0-9_-]{0,23}$ (lowercase, letters/digits/-/_).`
    );
  }
  if (name === "all" || name === "coordinator" || name.startsWith("coordinator-")) {
    die(`Reserved member name "${name}".`);
  }
}

function cmdInit(flags) {
  const title = flags.title || "Untitled Swarm";
  const goal = flags.goal || "";
  const cwd = process.cwd();
  const repoRoot = tryGit(["rev-parse", "--show-toplevel"], cwd);
  const baseBranch = repoRoot ? tryGit(["rev-parse", "--abbrev-ref", "HEAD"], repoRoot) : null;
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 12);
  const id = flags.id ? slugify(flags.id) : `${slugify(title)}-${stamp.slice(-6)}`;
  const targetDir = path.resolve(flags.dir || path.join(cwd, ".swarm", id));

  if (fs.existsSync(path.join(targetDir, "meta.json"))) {
    die(`Swarm directory already initialized: ${targetDir}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });

  const ts = nowIso();
  const meta = {
    id,
    title,
    goal,
    status: "active",
    created_at: ts,
    updated_at: ts,
    post_count: 0,
    repo_root: repoRoot,
    base_branch: baseBranch,
  };
  const roster = {
    members: {
      coordinator: {
        role: "coordinator",
        state: "working",
        model: flags.model || "default",
        workspace: "shared",
        owns: "orchestration, delegation, integration",
        avoid: "direct implementation edits",
        done: "all slices verified and integrated",
        added_at: ts,
        last_post_id: null,
        last_post_at: null,
        unread_mentions: 0,
        pending_wakeup: false,
      },
    },
  };

  writeJsonAtomic(path.join(targetDir, "meta.json"), meta);
  writeJsonAtomic(path.join(targetDir, "roster.json"), roster);
  fs.writeFileSync(path.join(targetDir, "board.jsonl"), "", "utf8");
  renderBoardMarkdownUnlocked(targetDir, meta, roster, []);

  let excluded = false;
  if (repoRoot && targetDir.startsWith(path.resolve(repoRoot, ".swarm"))) {
    excluded = ensureGitExclude(repoRoot);
  }

  process.stdout.write(
    JSON.stringify(
      {
        ok: true,
        id,
        title,
        dir: targetDir,
        board_md: path.join(targetDir, "BOARD.md"),
        repo_root: repoRoot,
        base_branch: baseBranch,
        git_excluded: excluded,
      },
      null,
      2
    ) + "\n"
  );
}

function cmdAdd(flags) {
  const dir = ensureSwarmDir(flags);
  const baseName = String(flags.name || "").toLowerCase();
  if (!baseName) die("Missing required --name <worker-name>");
  const role = String(flags.role || "worker").toLowerCase();
  if (!VALID_ROLES.has(role) || role === "coordinator") {
    die(`Invalid role "${role}". Use one of: worker, verifier, monitor, investigator.`);
  }
  const workspace = String(flags.workspace || "shared").toLowerCase();
  if (!["shared", "worktree"].includes(workspace)) {
    die(`Invalid --workspace "${workspace}". Use shared or worktree.`);
  }

  let briefText = "";
  if (flags["brief-file"]) {
    briefText = fs.readFileSync(path.resolve(flags["brief-file"]), "utf8").trim();
  } else if (flags.brief) {
    briefText = String(flags.brief).trim();
  }

  const tasks = flags.tasks
    ? String(flags.tasks)
        .split("||")
        .map((s) => s.trim())
        .filter(Boolean)
    : null;
  const count = tasks ? tasks.length : flags.count ? Number(flags.count) : 1;
  if (!Number.isInteger(count) || count < 1 || count > 20) {
    die("Invalid --count (must be an integer between 1 and 20).");
  }

  const entries = [];
  if (count === 1 && !tasks) {
    validateWorkerName(baseName);
    entries.push({ name: baseName, slice: null });
  } else {
    for (let i = 1; i <= count; i++) {
      const memberName = `${baseName}-${i}`;
      validateWorkerName(memberName);
      entries.push({ name: memberName, slice: tasks ? tasks[i - 1] : `slice ${i} of ${count}` });
    }
  }

  const created = withLock(dir, () => {
    const meta = readJson(path.join(dir, "meta.json"));
    const roster = readJson(path.join(dir, "roster.json"));

    for (const entry of entries) {
      if (roster.members[entry.name]) {
        die(`Member "@${entry.name}" already exists in roster (state: ${roster.members[entry.name].state}).`);
      }
    }

    const results = [];
    for (const entry of entries) {
      let worktreePath = null;
      let branch = null;
      if (workspace === "worktree") {
        if (!meta.repo_root) {
          die("Cannot use --workspace worktree outside a Git repository.");
        }
        const wtRoot = path.join(dir, "worktrees");
        fs.mkdirSync(wtRoot, { recursive: true });
        worktreePath = path.join(wtRoot, entry.name);
        branch = `swarm/${meta.id}/${entry.name}`;
        const baseRef = flags.base || "HEAD";
        runGit(["worktree", "add", "-b", branch, worktreePath, baseRef], meta.repo_root);
      }

      const owns = entry.slice
        ? flags.owns
          ? `${flags.owns} (${entry.slice})`
          : entry.slice
        : flags.owns || "(unspecified)";
      const avoid = flags.avoid || "files owned by other workers";
      const done = flags.done || "report diff summary, checks run, and notify verifier or coordinator";
      const model = flags.model || "default";

      roster.members[entry.name] = {
        role,
        state: "working",
        model,
        workspace,
        worktree_path: worktreePath,
        branch,
        owns,
        avoid,
        done,
        added_at: nowIso(),
        last_post_id: null,
        last_post_at: null,
        unread_mentions: 0,
        pending_wakeup: false,
      };

      const briefLines = [
        `@${entry.name} **Public Brief (${role})**`,
        entry.slice ? `- **Assigned slice:** ${entry.slice}` : null,
        `- **Owns:** ${owns}`,
        `- **Must not touch:** ${avoid}`,
        `- **Workspace:** ${worktreePath ? `isolated worktree at \`${worktreePath}\` on branch \`${branch}\`` : "shared workspace"}`,
        `- **Model:** ${model}`,
        `- **Done when:** ${done}`,
        briefText ? `\n${briefText}` : null,
      ].filter(Boolean);

      const post = appendPostUnlocked(dir, meta, roster, {
        from: "coordinator",
        to: entry.name,
        kind: "brief",
        body: briefLines.join("\n"),
        explicitOnly: true,
      });

      results.push({
        name: entry.name,
        role,
        workspace,
        worktree_path: worktreePath,
        branch,
        model,
        brief_post_id: post.id,
      });
    }
    return results;
  });

  process.stdout.write(JSON.stringify({ ok: true, added: created }, null, 2) + "\n");
}

function cmdPost(flags) {
  const dir = ensureSwarmDir(flags);
  const from = String(flags.from || "").replace(/^@/, "").toLowerCase();
  if (!from) die("Missing required --from <member>");
  let body = "";
  if (flags["body-file"]) {
    body = fs.readFileSync(path.resolve(flags["body-file"]), "utf8");
  } else if (flags.body) {
    body = String(flags.body);
  }
  if (!body.trim()) die("Missing required --body <text> or --body-file <path>");

  const senderState = flags.state ? String(flags.state).toLowerCase() : null;
  if (senderState && !VALID_STATES.has(senderState)) {
    die(`Invalid --state "${senderState}". Use working, waiting, paused, or killed.`);
  }

  const post = withLock(dir, () => {
    const meta = readJson(path.join(dir, "meta.json"));
    const roster = readJson(path.join(dir, "roster.json"));
    if (!roster.members[from]) {
      die(`Unknown sender "@${from}". Register the member first with "add".`);
    }
    if (roster.members[from].state === "killed") {
      die(`Member "@${from}" is killed and cannot post.`);
    }
    return appendPostUnlocked(dir, meta, roster, {
      from,
      to: flags.to || "",
      kind: flags.kind || "update",
      body,
      senderState,
    });
  });

  process.stdout.write(JSON.stringify({ ok: true, post }, null, 2) + "\n");
}

function cmdRead(flags) {
  const dir = ensureSwarmDir(flags);
  let posts = readPosts(dir);
  const since = flags.since ? Number(flags.since) : 0;
  if (since > 0) posts = posts.filter((p) => p.id > since);

  if (flags.from) {
    const author = String(flags.from).replace(/^@/, "").toLowerCase();
    posts = posts.filter((p) => p.from === author);
  }
  if (flags.mentions) {
    const target = String(flags.mentions).replace(/^@/, "").toLowerCase();
    posts = posts.filter((p) => p.to.includes("all") || p.to.includes(target));
  }
  if (flags.tail) {
    const n = Number(flags.tail);
    if (n > 0) posts = posts.slice(-n);
  }

  if (flags.json) {
    process.stdout.write(JSON.stringify(posts, null, 2) + "\n");
    return;
  }

  if (posts.length === 0) {
    process.stdout.write("(no matching posts)\n");
    return;
  }
  for (const p of posts) {
    const toStr = p.to.length > 0 ? p.to.map((r) => `@${r}`).join(", ") : "(board)";
    process.stdout.write(`#${p.id} [${p.kind}] @${p.from} -> ${toStr} (${p.ts})\n${p.body}\n\n`);
  }
}

function cmdStatus(flags) {
  const dir = ensureSwarmDir(flags);

  if (flags.member) {
    const name = String(flags.member).replace(/^@/, "").toLowerCase();
    const updated = withLock(dir, () => {
      const meta = readJson(path.join(dir, "meta.json"));
      const roster = readJson(path.join(dir, "roster.json"));
      const m = roster.members[name];
      if (!m) die(`Unknown member "@${name}".`);
      if (m.state === "killed") die(`Member "@${name}" is permanently killed.`);

      const changes = [];
      if (flags.state) {
        const nextState = String(flags.state).toLowerCase();
        if (!VALID_STATES.has(nextState) || nextState === "killed") {
          die(`Invalid --state "${nextState}". Use working, waiting, or paused (use "kill" to retire).`);
        }
        m.state = nextState;
        if (nextState === "working") {
          m.pending_wakeup = false;
          m.unread_mentions = 0;
        }
        changes.push(`state -> \`${nextState}\``);
      }
      if (flags.model) {
        const oldModel = m.model || "default";
        m.model = String(flags.model);
        changes.push(`model \`${oldModel}\` -> \`${m.model}\``);
      }
      if (flags.note) {
        m.note = String(flags.note);
        changes.push(`note: ${m.note}`);
      }
      if (changes.length === 0) {
        die("Specify at least one of --state, --model, or --note when passing --member.");
      }

      if (flags.model || flags.state === "paused") {
        appendPostUnlocked(dir, meta, roster, {
          from: "coordinator",
          to: name,
          kind: "steer",
          body: `@${name} status updated: ${changes.join("; ")}.`,
        });
      } else {
        const posts = readPosts(dir);
        writeJsonAtomic(path.join(dir, "roster.json"), roster);
        renderBoardMarkdownUnlocked(dir, meta, roster, posts);
      }
      return { name, ...m };
    });

    process.stdout.write(JSON.stringify({ ok: true, member: updated }, null, 2) + "\n");
    return;
  }

  const meta = readJson(path.join(dir, "meta.json"));
  const roster = readJson(path.join(dir, "roster.json"));
  const posts = readPosts(dir);
  const lastPost = posts.length > 0 ? posts[posts.length - 1] : null;
  const idleSeconds = lastPost ? Math.floor((Date.now() - Date.parse(lastPost.ts)) / 1000) : 0;

  const counts = { working: 0, waiting: 0, paused: 0, killed: 0 };
  const pendingWakeups = [];
  for (const [name, m] of Object.entries(roster.members)) {
    counts[m.state] = (counts[m.state] || 0) + 1;
    if (m.pending_wakeup && m.state !== "killed") {
      pendingWakeups.push({ name, unread_mentions: m.unread_mentions || 1 });
    }
  }

  const summary = {
    id: meta.id,
    title: meta.title,
    status: meta.status,
    post_count: posts.length,
    idle_seconds: idleSeconds,
    counts,
    pending_wakeups: pendingWakeups,
    members: roster.members,
  };

  if (flags.json) {
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
    return;
  }

  process.stdout.write(`Swarm: ${meta.title} (${meta.id}) [${meta.status}]\n`);
  process.stdout.write(
    `Posts: ${posts.length} | Idle: ${idleSeconds}s | Working: ${counts.working}, Waiting: ${counts.waiting}, Paused: ${counts.paused}, Killed: ${counts.killed}\n`
  );
  if (pendingWakeups.length > 0) {
    process.stdout.write(
      `Pending wakeups: ${pendingWakeups.map((w) => `@${w.name} (${w.unread_mentions})`).join(", ")}\n`
    );
  }
  process.stdout.write("\nRoster:\n");
  for (const [name, m] of Object.entries(roster.members)) {
    const wt = m.worktree_path ? ` [worktree: ${m.branch}]` : "";
    const lp = m.last_post_id ? `last=#${m.last_post_id}` : "no posts";
    process.stdout.write(`  @${name} (${m.role}) — ${m.state} | model=${m.model} | ${lp}${wt}\n`);
  }
}

function cmdGraph(flags) {
  const dir = ensureSwarmDir(flags);
  const posts = readPosts(dir);
  const edges = new Map();
  for (const p of posts) {
    for (const target of p.to || []) {
      const key = `${p.from}-->${target}`;
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }

  const format = String(flags.format || "mermaid").toLowerCase();
  if (format === "text") {
    if (edges.size === 0) {
      process.stdout.write("(no @mention edges yet)\n");
      return;
    }
    for (const [key, count] of edges.entries()) {
      const [from, to] = key.split("-->");
      process.stdout.write(`@${from} -> @${to}: ${count}\n`);
    }
    return;
  }

  process.stdout.write("flowchart LR\n");
  for (const [key, count] of edges.entries()) {
    const [from, to] = key.split("-->");
    const safeFrom = from.replace(/-/g, "_");
    const safeTo = to.replace(/-/g, "_");
    process.stdout.write(`  ${safeFrom}["@${from}"] -->|${count}| ${safeTo}["@${to}"]\n`);
  }
}

function checkWorktreeSafety(repoRoot, member) {
  if (!member.worktree_path || !fs.existsSync(member.worktree_path)) {
    return { exists: false, dirty: false, unmerged: 0 };
  }
  const statusOut = tryGit(["status", "--porcelain"], member.worktree_path);
  const dirty = Boolean(statusOut && statusOut.trim().length > 0);
  let unmerged = 0;
  if (member.branch && repoRoot) {
    const aheadOut = tryGit(["rev-list", "--count", `HEAD..${member.branch}`], repoRoot);
    unmerged = aheadOut ? Number(aheadOut) : 0;
  }
  return { exists: true, dirty, unmerged };
}

function cmdLand(flags) {
  const dir = ensureSwarmDir(flags);
  const name = String(flags.member || "").replace(/^@/, "").toLowerCase();
  if (!name) die("Missing required --member <worker-name>");
  const strategy = String(flags.strategy || "merge").toLowerCase();
  if (!["merge", "cherry-pick"].includes(strategy)) {
    die(`Invalid --strategy "${strategy}". Use merge or cherry-pick.`);
  }

  const result = withLock(dir, () => {
    const meta = readJson(path.join(dir, "meta.json"));
    const roster = readJson(path.join(dir, "roster.json"));
    const m = roster.members[name];
    if (!m) die(`Unknown member "@${name}".`);
    if (!m.worktree_path || !m.branch) {
      die(`Member "@${name}" does not have an isolated worktree.`);
    }

    const safety = checkWorktreeSafety(meta.repo_root, m);
    if (safety.dirty) {
      die(
        `Worktree for "@${name}" at ${m.worktree_path} has uncommitted changes. Commit or stash them before landing.`
      );
    }

    const targetBranch = flags.into || meta.base_branch || tryGit(["rev-parse", "--abbrev-ref", "HEAD"], meta.repo_root);
    const currentBranch = tryGit(["rev-parse", "--abbrev-ref", "HEAD"], meta.repo_root);
    if (targetBranch && currentBranch && targetBranch !== currentBranch) {
      runGit(["checkout", targetBranch], meta.repo_root);
    }

    if (safety.unmerged === 0) {
      // Nothing to merge; still clean up if requested
    } else if (strategy === "merge") {
      runGit(["merge", "--no-ff", m.branch, "-m", `Land swarm worker @${name} (${meta.id})`], meta.repo_root);
    } else {
      const commits = runGit(["rev-list", "--reverse", `HEAD..${m.branch}`], meta.repo_root)
        .split(/\r?\n/)
        .filter(Boolean);
      for (const sha of commits) {
        runGit(["cherry-pick", sha], meta.repo_root);
      }
    }

    let cleaned = false;
    if (!flags["no-cleanup"]) {
      if (fs.existsSync(m.worktree_path)) {
        runGit(["worktree", "remove", m.worktree_path], meta.repo_root);
      }
      tryGit(["branch", "-d", m.branch], meta.repo_root);
      m.worktree_path = null;
      m.branch = null;
      m.workspace = "shared";
      cleaned = true;
    }

    const post = appendPostUnlocked(dir, meta, roster, {
      from: "coordinator",
      to: name,
      kind: "update",
      body: `Landed @${name}'s work (${safety.unmerged} commit(s) via ${strategy} into \`${targetBranch}\`). Worktree cleaned: ${cleaned}.`,
    });

    return {
      member: name,
      commits_landed: safety.unmerged,
      target_branch: targetBranch,
      strategy,
      cleaned,
      post_id: post.id,
    };
  });

  process.stdout.write(JSON.stringify({ ok: true, landed: result }, null, 2) + "\n");
}

function cmdKill(flags) {
  const dir = ensureSwarmDir(flags);
  const name = String(flags.member || "").replace(/^@/, "").toLowerCase();
  if (!name) die("Missing required --member <worker-name>");
  if (name === "coordinator") die("Cannot kill the coordinator.");

  const res = withLock(dir, () => {
    const meta = readJson(path.join(dir, "meta.json"));
    const roster = readJson(path.join(dir, "roster.json"));
    const m = roster.members[name];
    if (!m) die(`Unknown member "@${name}".`);

    if (m.worktree_path) {
      const safety = checkWorktreeSafety(meta.repo_root, m);
      if ((safety.dirty || safety.unmerged > 0) && !flags.force) {
        die(
          `Refusing to kill "@${name}": worktree has dirty=${safety.dirty}, unmerged_commits=${safety.unmerged}. Run "land --member ${name}" first, or pass --force to discard.`
        );
      }
      if (safety.exists && meta.repo_root) {
        runGit(["worktree", "remove", ...(flags.force ? ["--force"] : []), m.worktree_path], meta.repo_root);
      }
      if (m.branch && meta.repo_root) {
        tryGit(["branch", flags.force ? "-D" : "-d", m.branch], meta.repo_root);
      }
      m.worktree_path = null;
      m.branch = null;
    }

    m.state = "killed";
    m.pending_wakeup = false;
    m.unread_mentions = 0;
    m.killed_at = nowIso();

    const reason = flags.reason ? ` Reason: ${flags.reason}` : "";
    const post = appendPostUnlocked(dir, meta, roster, {
      from: "coordinator",
      to: name,
      kind: "steer",
      body: `Retired @${name} (permanently killed).${reason}`,
    });

    return { member: name, post_id: post.id };
  });

  process.stdout.write(JSON.stringify({ ok: true, killed: res }, null, 2) + "\n");
}

function cmdClose(flags) {
  const dir = ensureSwarmDir(flags);
  const summary = flags.summary || "Swarm goal completed and verified.";

  const res = withLock(dir, () => {
    const meta = readJson(path.join(dir, "meta.json"));
    const roster = readJson(path.join(dir, "roster.json"));

    const unlanded = [];
    for (const [name, m] of Object.entries(roster.members)) {
      if (m.worktree_path) {
        const safety = checkWorktreeSafety(meta.repo_root, m);
        if (safety.dirty || safety.unmerged > 0) {
          unlanded.push({ name, ...safety });
        }
      }
    }
    if (unlanded.length > 0 && !flags.force) {
      die(
        `Unlanded worktrees remain: ${JSON.stringify(unlanded)}. Land or kill them before closing (or pass --force).`
      );
    }

    meta.status = "completed";
    meta.completed_at = nowIso();
    for (const [name, m] of Object.entries(roster.members)) {
      if (m.state === "working" && name !== "coordinator") {
        m.state = "waiting";
      }
      m.pending_wakeup = false;
    }

    const post = appendPostUnlocked(dir, meta, roster, {
      from: "coordinator",
      to: "all",
      kind: "done",
      body: `[done] ${summary}`,
      senderState: "waiting",
    });

    return { id: meta.id, status: meta.status, post_id: post.id, board_md: path.join(dir, "BOARD.md") };
  });

  process.stdout.write(JSON.stringify({ ok: true, closed: res }, null, 2) + "\n");
}

function printHelp() {
  process.stdout.write(`swarm-ctl.mjs — Portable multi-agent swarm board & worktree CLI

Commands:
  init    --title <title> [--goal <goal>] [--id <slug>] [--dir <path>] [--model <model>]
  add     --dir <path> --name <name> [--role worker|verifier|monitor|investigator]
          [--owns <paths>] [--avoid <paths>] [--done <criteria>] [--brief <text>|--brief-file <file>]
          [--workspace shared|worktree] [--base <ref>] [--model <model>] [--count <n>|--tasks "a||b"]
  post    --dir <path> --from <member> --body <text>|--body-file <file>
          [--to <m1,m2>] [--kind brief|update|question|review|blocker|done|steer|monitor]
          [--state working|waiting|paused]
  read    --dir <path> [--since <id>] [--mentions <member>] [--from <member>] [--tail <n>] [--json]
  status  --dir <path> [--member <name> --state <state> --model <model> --note <text>] [--json]
  graph   --dir <path> [--format mermaid|text]
  land    --dir <path> --member <name> [--into <branch>] [--strategy merge|cherry-pick] [--no-cleanup]
  kill    --dir <path> --member <name> [--reason <text>] [--force]
  close   --dir <path> [--summary <text>] [--force]
`);
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const cmd = positional[0];

try {
  switch (cmd) {
    case "init":
      cmdInit(flags);
      break;
    case "add":
      cmdAdd(flags);
      break;
    case "post":
      cmdPost(flags);
      break;
    case "read":
      cmdRead(flags);
      break;
    case "status":
      cmdStatus(flags);
      break;
    case "graph":
      cmdGraph(flags);
      break;
    case "land":
      cmdLand(flags);
      break;
    case "kill":
      cmdKill(flags);
      break;
    case "close":
      cmdClose(flags);
      break;
    case "help":
    case "--help":
    case "-h":
    case undefined:
      printHelp();
      break;
    default:
      die(`Unknown command "${cmd}". Run with --help to see usage.`);
  }
} catch (err) {
  if (err instanceof CliError) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(err.code);
  }
  process.stderr.write(`Error: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(1);
}
