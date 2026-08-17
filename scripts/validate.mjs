#!/usr/bin/env node
// Validates the marketplace listing, every plugin manifest it points at, and
// the frontmatter of every skill and command inside those plugins.

import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

const fail = (file, message) => errors.push(`${file}: ${message}`);

function readJson(file) {
  try {
    return JSON.parse(readFileSync(join(root, file), "utf8"));
  } catch (err) {
    fail(file, `unreadable or invalid JSON — ${err.message}`);
    return null;
  }
}

// Minimal YAML frontmatter reader: top-level `key: value` pairs only, which is
// all a SKILL.md or command manifest is allowed to carry.
function frontmatter(file) {
  const text = readFileSync(join(root, file), "utf8");
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---", 4);
  if (end === -1) return null;
  const out = {};
  let key = null;
  for (const line of text.slice(4, end).split("\n")) {
    const match = /^([a-zA-Z][\w-]*):\s*(.*)$/.exec(line);
    if (match) {
      key = match[1];
      out[key] = match[2].trim();
    } else if (key && line.startsWith(" ")) {
      out[key] = `${out[key]} ${line.trim()}`.trim();
    }
  }
  return out;
}

const marketplace = readJson(".claude-plugin/marketplace.json");
if (marketplace) {
  if (!marketplace.name) fail("marketplace.json", "missing `name`");
  if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) {
    fail("marketplace.json", "`plugins` must be a non-empty array");
  }

  for (const entry of marketplace.plugins ?? []) {
    const label = `marketplace.json → ${entry.name ?? "<unnamed>"}`;
    if (!entry.name) fail(label, "missing `name`");
    if (!entry.description) fail(label, "missing `description`");
    if (typeof entry.source !== "string") {
      fail(label, "`source` must be a path string");
      continue;
    }

    const pluginDir = entry.source.replace(/^\.\//, "");
    const manifestPath = `${pluginDir}/.claude-plugin/plugin.json`;
    if (!existsSync(join(root, manifestPath))) {
      fail(label, `no plugin manifest at ${manifestPath}`);
      continue;
    }

    const plugin = readJson(manifestPath);
    if (!plugin) continue;
    if (plugin.name !== entry.name) {
      fail(manifestPath, `name "${plugin.name}" does not match listing "${entry.name}"`);
    }
    if (entry.version && plugin.version !== entry.version) {
      fail(manifestPath, `version ${plugin.version} does not match listing ${entry.version}`);
    }

    const mcpPath = `${pluginDir}/.mcp.json`;
    if (existsSync(join(root, mcpPath))) readJson(mcpPath);

    const skillsDir = join(root, pluginDir, "skills");
    if (existsSync(skillsDir)) {
      for (const name of readdirSync(skillsDir)) {
        if (!statSync(join(skillsDir, name)).isDirectory()) continue;
        const skillPath = `${pluginDir}/skills/${name}/SKILL.md`;
        if (!existsSync(join(root, skillPath))) {
          fail(skillPath, "skill directory has no SKILL.md");
          continue;
        }
        const meta = frontmatter(skillPath);
        if (!meta) {
          fail(skillPath, "missing YAML frontmatter");
          continue;
        }
        if (meta.name !== name) {
          fail(skillPath, `frontmatter name "${meta.name}" does not match directory "${name}"`);
        }
        // The description is the only thing the model sees when deciding
        // whether to load the skill — a thin one makes the skill unreachable.
        if (!meta.description || meta.description.length < 60) {
          fail(skillPath, "description missing or too short to trigger reliably");
        }
      }
    }

    const commandsDir = join(root, pluginDir, "commands");
    if (existsSync(commandsDir)) {
      for (const name of readdirSync(commandsDir)) {
        if (!name.endsWith(".md")) continue;
        const commandPath = `${pluginDir}/commands/${name}`;
        const meta = frontmatter(commandPath);
        if (!meta?.description) fail(commandPath, "missing frontmatter `description`");
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`validation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log("manifests, skills and commands validated");
