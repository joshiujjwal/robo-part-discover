# RoboPartDiscover 🤖

> **A goal-first robot builder** — clarify what your robot should do, compare architectures, choose subsystems, then select compatible parts.

![Status](https://img.shields.io/badge/status-🚧%20Early%20Development-orange)
![Stack](https://img.shields.io/badge/stack-TypeScript%20%7C%20Node.js%20%7C%20React-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## What It Does

The current implementation direction is a PCPartPicker-style robot planner:
goal → requirements → architecture comparison → subsystems → parts → saved build.
Beginners and advanced builders use the same evidence-based compatibility rules.
The first catalog targets small indoor wheeled robots and tabletop humanoid/torso
kits. Walking humanoids remain exploration-only. Prices are dated observations,
not live quotes, and unknown specifications never count as verified compatibility.

Firmware, wiring, assembly generation and autonomous ordering are deferred.
The original generation vision below is historical context, not an implemented
feature list. See `docs/spec.md` and the current roadmap in `TODO.md`.

### Working prototype and current limits

**Live prototype:** https://robo-part-discover.vercel.app

**API health:** https://robo-part-discover-api.vercel.app/health

Both Vercel projects deploy automatically from GitHub `main`. A dedicated Neon
PostgreSQL database has the project migration applied. Browser sign-in, private
save/reload, owner isolation, revision conflicts, opt-in public snapshots and
revocation have been verified on the deployed app, alongside the four builder
journeys. Clerk currently uses a development instance; an owned custom domain
and Clerk DNS/production-instance configuration remain a production release gate.

The guided discovery API and frontend support requirements, architecture
comparison, subsystem exploration, source-linked starter configurations and
parts, compatibility gaps, local drafts and BOM exports. The initial Pololu
product observations are pending human
review; **no build is currently labeled purchase-ready**. Torso options are
conceptual until a qualifying reviewed kit is added.

Local discovery does not require AI, supplier, database or account credentials.
Cloud saves additionally require configured Clerk keys, PostgreSQL and applied
migrations. Persistence integration tests cover real migrations, owner isolation,
concurrent saves and sharing on a private PostgreSQL 16 instance without Docker.

The wheeled starter fills one assembled platform, four AAA cells and its
programming cable after applicable requirements are confirmed. Changing a
quantity makes it a custom build and triggers revalidation. The Poppy Torso
reference explains a table-mounted upper-body option, but is not a complete
selectable BOM or a current supplier quote.

The home page also includes example project breakdowns: an apartment
plant-watering rover concept, a LeRobot/SO-101 tabletop learning reference, and
UMI demonstration capture with a separate robot-deployment path. Each explains
subsystems, open questions, simpler alternatives and limitations. Planning an
example opens an editable mission with no architecture or parts preselected.
External hardware guides are linked, not imported as reviewed catalog kits.

You type: *"Build me a 4-wheeled line-following robot with obstacle avoidance and WiFi telemetry."*

RoboPartDiscover returns:

| Output | Description |
|---|---|
| 🛒 **BOM** | Itemised hardware list with part numbers, suppliers, and prices |
| ⚡ **Firmware** | Arduino / MicroPython / Rust-embedded starter code |
| 🔌 **Wiring Diagram** | Auto-generated SVG schematic (pin-by-pin) |
| 📦 **Software Stack** | ROS2 / custom middleware scaffolded and ready to clone |
| 📖 **Build Guide** | Step-by-step assembly instructions |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Backend API | Node.js + Express + TypeScript |
| AI Engine | OpenAI GPT-4o / Anthropic Claude (structured outputs) |
| BOM Data | Octopart API + Digi-Key API |
| Wiring Render | KiCanvas / SVG generation |
| Database | PostgreSQL + Prisma ORM |
| Auth | Clerk |
| Deployment | Vercel frontend/API + hosted PostgreSQL |

---

## Getting Started

```bash
# Clone
git clone https://github.com/joshiujjwal/robo-part-discover.git
cd robo-part-discover

# Install dependencies
npm install
npm run db:generate

# Set up environment
cp .env.example .env
# Local discovery works without provider keys.
# Export server variables from your environment when enabling cloud saves.

# Optional cloud storage: start PostgreSQL and apply migrations
# docker compose up -d
# export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/robopartdiscover
# export CLERK_SECRET_KEY=... CLERK_PUBLISHABLE_KEY=...
# Set VITE_CLERK_PUBLISHABLE_KEY in packages/ui/.env.local
# Then:
# npm run db:migrate

# Start dev servers (frontend + backend), without cloud configuration
npm run dev
```

The API uses port 3001 and the frontend uses port 5173. Keep secret keys out of
frontend environment files. For cloud storage in production, use:

```bash
npm run db:migrate:deploy
```

### Deploy with Vercel

Create two Vercel projects connected to this GitHub repository:

| Setting | Frontend | API |
|---|---|---|
| Root Directory | `packages/ui` | `packages/api` |
| Framework | Vite | Express |
| Install Command | `npm ci --include=dev --prefix ../..` | `npm ci --include=dev --prefix ../..` |
| Build Command | `npm run build` | `npm run db:generate && npm run build` |
| Output Directory | `dist` | Framework default |
| Node.js | 22.x | 22.x |

Keep **Include source files outside of the Root Directory** enabled for both
projects. Workspace dependencies and frontend schemas require the repository
root and API source. The checked-in workspace `vercel.json` files configure
frameworks and builds; root directories are Vercel project settings.
Installation runs against the root lockfile so shared TypeScript and test-type
dependencies remain available during builds. The root `packages/api/app.ts`
adapter takes precedence over the injectable `src/app.ts` factory and forwards
the configured handler from `src/index.ts`, preserving isolated factory tests.

Deploy the API first, then set `VITE_API_URL` on the frontend to its stable
production origin (without `/api/v1`). Set `FRONTEND_ORIGIN` on the API to the
frontend's stable production origin and redeploy. Vite environment variables
are embedded at build time, so changing them requires rebuilding the frontend.
Use production aliases, not deployment-specific preview URLs.

Discovery and browser-local saves need no additional credentials. To enable
private cloud saves, configure `DATABASE_URL`, `CLERK_SECRET_KEY` and
`CLERK_PUBLISHABLE_KEY` on the API, plus `VITE_CLERK_PUBLISHABLE_KEY` on the
frontend. Configure the frontend domain in Clerk and apply
`npm run db:migrate:deploy` to the intended PostgreSQL database before enabling
saves. Use provider-supported connection pooling for API traffic and a separate
database for preview deployments. Never put secret keys or database URLs in
`VITE_*` variables.

The native Clerk integration initially supplies development-instance keys when
no custom domain is configured, even in Vercel's production environment. This
supports a public prototype, not production-ready authentication. Configure an
owned custom domain and Clerk's required DNS records before switching to a
production instance. Its `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` must also be mapped
to `VITE_CLERK_PUBLISHABLE_KEY` on the frontend and `CLERK_PUBLISHABLE_KEY` on
the API. Only the publishable key belongs in browser-exposed variables.

Run Vercel CLI deployments from the repository root with an explicit
`--project` and `--scope`. Do not run from a workspace when the project's
Root Directory already points to that workspace. `.vercelignore` excludes
local environment files, caches and the user-owned `goal.md` from CLI uploads.

### Run Tests

```bash
npm test              # all tests
npm run test:watch    # watch mode
npm run test:coverage # with coverage report
npm run test:integration # private PostgreSQL; no shared database used
npx playwright install chromium
npm run test:e2e      # isolated Chromium user journeys
npm run catalog:validate # validates observations, not build readiness
```

Integration tests require a non-root account and the installed platform-specific
`embedded-postgres` package. They use random loopback ports, temporary
directories and generated credentials, and stop/remove their database after the
suite. They do not migrate the database in your configured `DATABASE_URL`.

### Lint & Format

```bash
npm run lint
npm run format
```

---

## Project Structure

```
robo-part-discover/
├── src/
│   ├── api/          # Express routes, middleware, validation
│   ├── ai/           # LLM prompt engineering, structured output parsing
│   ├── bom/          # BOM generation, supplier lookups, pricing
│   ├── firmware/     # Firmware template generation (Arduino, MicroPython, Rust)
│   ├── wiring/       # Wiring diagram SVG generation
│   └── ui/           # React frontend (Vite)
├── tests/            # Mirror of src/ — unit + integration tests
├── docs/
│   ├── spec.md       # Feature specification
│   └── adr/          # Architecture Decision Records
├── .github/
│   ├── copilot-instructions.md
│   └── instructions/
├── CLAUDE.md         # AI agent context
├── AGENTS.md         # OpenAI Codex instructions
└── TODO.md           # Evidence-gated task breakdown
```

---

## Contributing

1. Read `TODO.md` and pick a task in the current phase
2. **Write failing tests first** (red phase) — no exceptions
3. Implement until tests pass (green phase)
4. Run `npm run lint && npm test` — both must be clean
5. Open a PR with: what you changed, test output screenshot, any open questions
6. Keep PRs small and focused — one feature/fix per PR

> PRs without passing tests or evidence of manual testing will not be merged.

---

## 🚀 Improvement Proposals

### First-Principles Analysis
- **The "bolt.new for robotics" framing is accurate but hides the key difficulty**: bolt.new generates web code in a well-defined, text-based domain with established patterns; robotics hardware spans thousands of incompatible components, evolving datasheets, and physical compatibility constraints that are not captured in any single structured API.
- **The BOM and the firmware are interdependent artifacts**: if the LLM selects a particular motor driver, the firmware must use that driver's specific register map and timing; a system that generates both must maintain internal consistency across outputs — this is a hard constraint-satisfaction problem, not just text generation.
- **Hardware availability and pricing are volatile**: Octopart/Digi-Key stock and prices change daily; a BOM generated today may be unbuildable next week; the system needs real-time availability checks, not cached prices, before the BOM is presented as actionable.
- **The wiring diagram is the highest-value and hardest output to get right**: pin mapping errors in a wiring diagram can destroy components or create fire hazards; auto-generated SVG schematics must be validated against known-safe pinout databases, not just hallucinated from training data.

### Key Risks & Assumptions
- **Assumes the LLM has accurate knowledge of component pinouts and register maps** — this is false for long-tail components; the model will hallucinate plausible-looking but incorrect pin assignments; the firmware and wiring outputs require ground-truth component databases, not LLM memory.
- **The Octopart and Digi-Key APIs have rate limits, authentication requirements, and terms of service restrictions** — building a production system on top of them requires API agreements that may not be available at the hobbyist/startup tier.
- **No mention of a feedback loop for incorrect BOMs or firmware** — when a user reports that the generated firmware doesn't compile or the BOM is missing a component, there is no mechanism to improve; without this loop, the system's accuracy is bounded by its training data forever.
- **ROS2 scaffolding generation requires knowledge of the specific hardware interfaces selected** — generating a generic ROS2 skeleton is trivial; generating one that correctly interfaces with the selected sensors and actuators requires component-specific knowledge that the LLM may not reliably possess.

### Concrete Improvement Ideas
1. **Build a curated, structured component database as the foundational layer** — before any LLM integration, create a database of 500 common robotics components (sensors, motors, microcontrollers) with verified pinouts, datasheets, and compatibility rules; the LLM selects from this database, not from training memory; this eliminates hallucinated pinouts (highest safety impact).
2. **Add real-time stock and price verification** — after BOM generation, verify each part number against the Octopart API and flag unavailable or end-of-life components before presenting to the user; offer substitution suggestions for unavailable parts.
3. **Implement a human-in-the-loop review step for wiring diagrams** — add a "verify this wiring" step where the user confirms the diagram before firmware is generated; add prominent warnings that AI-generated schematics must be reviewed by someone with electronics experience before powering hardware.
4. **Add a "validate firmware compiles" CI step** — for each firmware output (Arduino/MicroPython), run an actual compilation check (Arduino CLI or MicroPython cross-compiler) before delivering to the user; catch syntax errors and missing libraries automatically.
5. **Start with a constrained component catalog (Arduino Nano + common shields)** — limit v1 to a well-known platform with excellent community documentation; this drastically reduces hallucination risk and lets you build a track record of correct outputs before expanding to exotic components.
6. **Build community-contributed correction workflows** — let users submit corrections to generated BOMs and firmware; store verified corrections as few-shot examples for future generations; this creates a flywheel where each user interaction improves quality for the next.
