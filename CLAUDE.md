# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Plannotator is a plan review UI for Claude Code that intercepts `ExitPlanMode` via hooks, letting users approve or request changes with annotated feedback. It also supports OpenCode.

## Commands

```bash
bun install              # Install dependencies

# Development
bun run dev:hook         # Hook server (port 3000)
bun run dev:portal       # Portal editor for share.plannotator.ai
bun run dev:marketing    # Marketing site for plannotator.ai

# Build
bun run build:hook       # Single-file HTML for hook → apps/hook/dist/index.html
bun run build:opencode   # OpenCode plugin build
bun run build            # Build both hook and opencode

# Test
bun test                           # Run all tests
bun test packages/server           # Run tests in specific package
bun test packages/server/project   # Run specific test file

# Local plugin testing
claude --plugin-dir ./apps/hook
```

## Architecture

### Monorepo Structure (Bun workspaces)

**Apps** (deployable endpoints):
- `apps/hook/` - Claude Code plugin. Entry: `server/index.ts` reads stdin, starts ephemeral Bun server, outputs JSON decision to stdout
- `apps/opencode-plugin/` - OpenCode plugin with `submit_plan` tool
- `apps/portal/` - Share portal at share.plannotator.ai
- `apps/marketing/` - Marketing site at plannotator.ai

**Packages** (shared code):
- `packages/server/` - Shared Bun server: `startPlannotatorServer()`, plan storage, browser opening, Obsidian/Bear integrations
- `packages/ui/` - React components (Viewer, Toolbar, Settings), types, and utilities (parser, sharing, storage)
- `packages/editor/` - Main `App.tsx` used by hook and portal apps

### Hook Flow

```
Claude calls ExitPlanMode
        ↓
PermissionRequest hook fires → apps/hook/server/index.ts
        ↓
Bun server reads plan from stdin JSON (tool_input.plan)
        ↓
startPlannotatorServer() starts on random port, opens browser
        ↓
User reviews plan, adds annotations
        ↓
Approve → stdout: {"hookSpecificOutput":{"decision":{"behavior":"allow"}}}
Deny    → stdout: {"hookSpecificOutput":{"decision":{"behavior":"deny","message":"..."}}}
```

### Key Types (packages/ui/types.ts)

- `Block` - Parsed markdown unit (heading, paragraph, code, list-item, blockquote, hr)
- `Annotation` - User feedback on a text selection (DELETION, INSERTION, REPLACEMENT, COMMENT, GLOBAL_COMMENT)
- `EditorMode` - selection | redline

### Important Patterns

**Single-file HTML builds**: The hook embeds the entire React app as a single HTML file using `vite-plugin-singlefile`. The built file is imported at compile time: `import indexHtml from "../dist/index.html" with { type: "text" }`.

**Cookie-based settings**: Uses cookies instead of localStorage because each hook invocation runs on a random port. See `packages/ui/utils/storage.ts`.

**Text highlighting**: Uses `web-highlighter` library for normal text. Code blocks use manual `<mark>` wrapping since web-highlighter can't select inside `<pre>`.

**URL sharing**: Plans + annotations are compressed via deflate and stored in URL hash. See `packages/ui/utils/sharing.ts`.

## Server API (packages/server/index.ts)

| Endpoint              | Method | Purpose                                    |
| --------------------- | ------ | ------------------------------------------ |
| `/api/plan`           | GET    | Returns `{ plan, origin }`                 |
| `/api/approve`        | POST   | Approve plan (body: planSave, agentSwitch, obsidian, bear, feedback) |
| `/api/deny`           | POST   | Deny plan (body: feedback, planSave)       |
| `/api/image`          | GET    | Serve image by path query param            |
| `/api/upload`         | POST   | Upload image, returns temp path            |
| `/api/obsidian/vaults`| GET    | Detect available Obsidian vaults           |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PLANNOTATOR_REMOTE` | Set to `1` for remote mode (devcontainer, SSH). Uses fixed port, skips browser open. |
| `PLANNOTATOR_PORT` | Fixed port. Default: random locally, `19432` for remote. |
| `PLANNOTATOR_HOST` | Host/IP to bind to. Default: `localhost`. Use `0.0.0.0` for all interfaces (LAN access). |
| `PLANNOTATOR_BROWSER` | Custom browser to open plans in. |
