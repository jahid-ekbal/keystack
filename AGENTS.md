<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Stack

| Pkg           | Ver                | Note                                                                                                                                                                 |
| ------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js       | ^16.3              | `reactCompiler: true`, `typedRoutes: true`                                                                                                                           |
| React         | ^19.2              |                                                                                                                                                                      |
| TypeScript    | ^5.9               | strict, ESNext module, bundler resolution                                                                                                                            |
| Prisma        | ^7.10              | Uses `prisma-client` generator (not `prisma-client-js`). Output: `generated/prisma`. Driver adapter: `@prisma/adapter-libsql` for SQLite. Config: `prisma.config.ts` |
| shadcn/ui     | base-vega style    | Components in `src/components/shadcnui/`. Aliased as `@/components/shadcnui`                                                                                         |
| Base UI React | ^1.7               | Primitive provider for shadcn components (e.g., `@base-ui/react/button`)                                                                                             |
| Tailwind CSS  | ^4.3               | `@tailwindcss/postcss` plugin, `tw-animate-css`, `shadcn/tailwind.css`                                                                                               |
| Zod           | ^4.5               | Schema validation                                                                                                                                                    |
| env           | @t3-oss/env-nextjs | Split: `src/lib/env/serverEnv.ts` + `clientEnv.ts`                                                                                                                   |

Path aliases: `@/*` → `./src/*`, `@generated/*` → `./generated/*`.

Engines: Node >= 24, npm >= 11.

## Scripts

| Script       | Runs                                     |
| ------------ | ---------------------------------------- |
| `dev`        | `next dev`                               |
| `build`      | `prisma generate && next build`          |
| `start`      | `next start`                             |
| `lint`       | `eslint` only                            |
| `lint:check` | `next typegen && tsc --noEmit && eslint` |
| `migrate`    | `prisma migrate dev && prisma generate`  |
| `studio`     | `prisma studio --browser none`           |

## Agent behavior

- **Ask questions with `ask_question`**: When ambiguous, planning, or before destructive actions, always ask via the `ask_question` tool. Multi-select is allowed when appropriate. Always ask ONE focused question at a time, because an earlier answer can change the next question and its options. Continue asking until no loose ends are left.
- **Persistent rules in English**: Write all project-wide instructions and conventions into `AGENTS.md` in English.
- **No duplicate features, routes, or components**: Never duplicate features or navigation options across the page, header, topbar, sidebar, or footer. If an action or route link is already rendered on the current page or inside an accessible navigation bar, omit it from secondary chrome. Specifically, hide Login and Get Started from headers and footers on `/login` and `/register`, and hide API Docs and Get Started from the top bar on `/` since the landing hero already exposes them. Any UI component or pattern reused two or more times, such as buttons, stat cards, toggle controls, badges, or loading skeletons, must live in a single shared global component under `src/components/`.
- **Uniform card proportions and route skeleton loading**: Sibling cards inside grid layouts must maintain uniform heights (`h-full`) and visual density when displaying paired content. Every public and private route must ship a layout-matched `loading.tsx` skeleton backed by shared global skeleton primitives, paired with global up and down scroll progress indicators.
- **Route group separation**: Separate `src/app/` into `(public)` and `(private)` route groups, each with its own dedicated layout.
- **Links styled as buttons**: When a link needs to look like a button, use Next.js `Link` with `buttonVariants`, for example:

  ```tsx
  <Link
    href="#"
    className={buttonVariants({ variant: "secondary", size: "sm" })}
  >
    Login
  </Link>
  ```

- **Use your full toolkit**: Reach for `websearch`, `webfetch`, and any other available tools whenever they improve correctness. Do not answer from memory what a live tool can verify. Use `rg` (ripgrep) for file and content searches in the shell when it is installed.
- **Decisions between options**: When a choice exists, evaluate all options first, pick the best one, then ask the user with every option listed (chosen one included and marked) before proceeding. Never silently pick one.
- **Update this file** when you discover non-obvious gotchas, fixes, or conventions.
- **Use skills + MCPs** before writing code matching `prisma-*`, `next-*`, `better-auth-*`, `zod`, etc. Use `shadcn` MCP for component add/search/audit. Use `better-auth` MCP for auth docs.

## Verification

- **Primary**: `bun run lint`, eslint only. This is the default check.
- **Heavy gates**: `bun lint:check` runs `next typegen`, `tsc --noEmit`, and `eslint`. `bun run build` runs `prisma generate && next build`. Use these only when requested or when `playwright-cli` testing fails, since the dev server already runs typegen and typechecks during browser verification.
- **Browser**: Use `playwright-cli` for UI verification, via `bunx playwright-cli` if it is not installed. Enumerate capabilities with `playwright-cli --help`.
- **Headed mode**: Always run visible with `--headed`, e.g. `playwright-cli open --headed ...`.
- **Seeded credentials**: Use the login credentials from `seed.ts` when verifying authenticated flows with `playwright-cli`.
- **Look at the page**: The agent has vision. Use `playwright-cli screenshot` and actually inspect layout, badges, dialogs, and styling. Do not rely on accessibility snapshots alone.
- **Click-testing**: Prefer CLI-driven click-testing against the running dev server.
- **Artifacts**: Snapshots, console logs, and screenshots land in `.playwright-cli/`, which is gitignored.
- **Test cleanup**: Always remove all test data created during tests once testing completes. Also remove `playwright-cli` test data, such as session data and temporary artifacts, once testing completes.
- **Cheat-sheet**: Maintain `playwright-cli.md` at the repo root, a running record of UI element names, routes, form shapes, and flow gotchas discovered while testing. Consult it before scanning snapshots, and append new learnings as they are discovered.
- **`playwright-cli` command reference** (from `bunx playwright-cli --help`):
  - **Session syntax**: `playwright-cli <command> [args] [options]` or `playwright-cli -s=<session> <command> [args] [options]`. Global flags: `--help [command]`, `--json`, `--raw`, `--version`.
  - **Core**: `open [url]`, `attach [name]`, `close`, `detach`, `goto <url>`, `type <text>`, `click <target> [button]`, `dblclick <target> [button]`, `fill <target> <text>`, `drag <startTarget> <endTarget>`, `drop <target>`, `hover <target>`, `select <target> <val>`, `upload <files...>`, `check <target>`, `uncheck <target>`, `snapshot [target]`, `find [text]`, `eval <func> [target]`, `dialog-accept [prompt]`, `dialog-dismiss`, `resize <w> <h>`, `delete-data`.
  - **Navigation**: `go-back`, `go-forward`, `reload`.
  - **Keyboard & Mouse**: `press <key>`, `keydown <key>`, `keyup <key>`, `mousemove <x> <y>`, `mousedown [button]`, `mouseup [button]`, `mousewheel <dx> <dy>`.
  - **Save as**: `screenshot [target]`, `pdf`.
  - **Tabs**: `tab-list`, `tab-new [url]`, `tab-close [index]`, `tab-select <index>`.
  - **Storage**: `state-load <filename>`, `state-save [filename]`, `cookie-list`, `cookie-get`, `cookie-set`, `cookie-delete`, `cookie-clear`, `localstorage-list`, `localstorage-get`, `localstorage-set`, `localstorage-delete`, `localstorage-clear`, `sessionstorage-list`, `sessionstorage-get`, `sessionstorage-set`, `sessionstorage-delete`, `sessionstorage-clear`.
  - **Emulation**: `set-color-scheme`, `set-reduced-motion`, `set-forced-colors`, `set-contrast`, `set-media`, and matching `clear-*` commands.
  - **Network**: `requests`, `request <index>`, `request-headers <index>`, `request-body <index>`, `response-headers <index>`, `response-body <index>`, `route <pattern>`, `route-list`, `unroute [pattern]`, `network-state-set <state>`.
  - **DevTools**: `console [min-level]`, `run-code [code]`, `recording-start`, `recording-stop`, `tracing-start`, `tracing-stop`, `video-start [filename]`, `video-stop`, `video-chapter <title>`, `video-show-actions`, `video-hide-actions`, `show`, `pause-at <location>`, `resume`, `step-over`, `generate-locator <target>`, `highlight [target]`.
  - **WebMCP**: `webmcp-list`, `webmcp-call <name>`.
  - **Install & Browser sessions**: `install`, `install-browser [browser]`, `list`, `close-all`, `kill-all`.

## Project structure

```
src/
  app/              # App Router (layout.tsx, page.tsx, globals.css)
  components/
    Layout/         # Header, ThemeToggleButton
    Providers/      # ThemeProvider (next-themes)
    shadcnui/       # shadcn primitives (button.tsx, toast.tsx)
  hooks/            # Custom hooks (currently empty)
  lib/
    dbClient/       # Prisma singleton with libSQL adapter
    env/            # serverEnv.ts, clientEnv.ts (t3-env)
    fonts.ts        # next/font (Geist, Inter)
    types.ts        # LayoutProps
    utils.ts        # cn() helper (clsx + tailwind-merge)
  server/           # API routes placeholder (empty)
generated/prisma/   # Prisma client output (gitignored)
public/uploads/     # User uploads (all files ignored except .gitkeep)
```

## Gitignore pattern: uploads

`public/uploads/*` + `!public/uploads/.gitkeep` ignores all uploaded files but keeps the empty dir tracked via `.gitkeep`. Do not add `public/uploads/` itself to gitignore.

## Code style

- **Functions**: Always use arrow functions (`const foo = () => {}`), never `function` declarations. Exception: `src/components/shadcnui/` keeps its generated style.
- **No em dashes**: Never use em dashes in prose, comments, or docs. Use periods or commas instead. Also avoid parentheses, en dashes, and hyphens as dash substitutes.

## Key restrictions

- **ESLint**: `package.json` currently uses `eslint@^10.17.0` with `eslint-config-next@^16.5.3`. Keep synced with repo dependencies.
- **TypeScript**: Currently `^5.9`. TS 7.0 blocked until typescript-eslint API stabilizes. Do not migrate.
- **shadcn CLI v4 gotcha**: Newly generated files under `src/components/shadcnui/` may emit `import { cn } from "cn"` instead of `import { cn } from "@/lib/utils"`. Always rewrite those imports after adding components.
- **Communication**: Ask planning and clarifying questions in Bengali when requested by the user, while keeping `AGENTS.md` rules in English.

## Form patterns

Schemas live in `src/lib/zodSchema.ts`. Export both the schema and `type X = z.infer<typeof xSchema>`.

Components use `"use client"`, `react-hook-form` + `@hookform/resolvers/zod`, and shadcn primitives:

```typescript
const { handleSubmit, control, formState: { isSubmitting } } = useForm({
  resolver: zodResolver(mySchema),
  defaultValues: { ... },
  mode: "all",
});
```

Each field goes through `Controller`:

```typescript
<Controller
  name="fieldName"
  control={control}
  render={({ field, fieldState }) => (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor={field.name}>Label</FieldLabel>
      <Input {...field} id={field.name} aria-invalid={fieldState.invalid} autoComplete="..." />
      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
    </Field>
  )}
/>
```

Submit: `<form onSubmit={handleSubmit(handler)} noValidate>`. Button disabled while submitting with icon toggle.

## Git commits

Use PowerShell here-strings:

```powershell
git commit -m @"
<commit message here>
"@
```

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
