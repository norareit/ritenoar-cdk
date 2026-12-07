---
kind: task
status: implemented
timestamp: 2026-12-07T01:03:26Z
---

# 0002 Move to AgentRite 9.0.0

## Log

- 2026-12-07T01:03:26Z [human] asked for every AgentRite project to move to 9.0.0, the release that supports OpenCode 2
  only, as the host moves to OpenCode 2
- 2026-12-07T01:03:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote this record. A task: the release
  is named and its "Worth knowing when you update" sections say what a project does. The project is on 8.5.0, so the
  move also takes in the sections of 9.0.0. The work is:
    - `npm install --save-dev agentrite@9.0.0`, which moves the devDependency from 8.5.0 to 9.0.0 (with a caret, as now)
      and changes `package-lock.json`
    - `npx agentrite refresh`, committing what it rewrites with the move. In 9.0.0 it also writes the `pre-commit` hook
      in `.git/hooks/`, which is not tracked
    - `npm test` and `npm run check-changes`, after the move
    - A start of the sandbox, which the human runs: the first start after the update builds the image again, now on
      Debian 13. OpenCode 2 in this project's sandbox is logged in to once, at that first start, since each project's
      sandbox keeps its own login
  What the release changes for this project, as read from `agentrite.json`, `sandbox/` and `changes/` before writing:
    - `agentrite.json` names `opencode`, so 9.0.0 needs OpenCode 2 on the host. The host runs OpenCode 2.4.5 since its
      change 0013. `sandbox/compose.project.yml` gives no `OPENCODE_VERSION`, so no version of 1 is refused
    - The host's local model providers stay in OpenCode 1's shape, which 9.0.0 still reads
    - The project has no `sandbox/Dockerfile` of its own, so Debian 13 lacking a package does not concern it
    - Every role `agentrite.json` names is the kit's own, so no role of the project's own has a name 9.0.0 reserves or a
      `parallelizable` it refuses
    - No unit is `in-progress`, so no review or proposed decline in the old words waits for `npx agentrite complete`
    - From the refresh on, a commit that stages a Markdown file with a line of prose over 120 characters is refused
      until `npx agentrite wrap` has wrapped it
    - `./sandbox.sh <unit>` refuses a unit that is `draft` on the default branch, so this unit is approved before it is
      run in the sandbox
  Not checked: what the refresh of 9.0.0 rewrites here, the image build on Debian 13, and the OpenCode 2 login in the
  sandbox. Status left at `draft` for the human's approval
- 2026-12-07T12:09:29Z [human] asked for the local model server to be available in every project, `"modelServer": true`,
  and for every project to support every harness of the kit, adding Codex, `codex`, Junie, `junie`, and Antigravity CLI,
  `agy`, to `harnesses`, as part of this move
- 2026-12-07T12:09:29Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, widened the work to the request.
  agentrite-gui took in Junie and Antigravity CLI the same way in its unit 0001. The work gains:
    - `"modelServer": false` in `agentrite.json` becomes `true`
    - `harnesses` in `agentrite.json` becomes `["claude", "opencode", "codex", "junie", "agy"]`, the five harnesses
      9.0.0 knows, and `npx agentrite init` of 9.0.0 writes the `.codex/config.toml`, `.junie/AGENTS.md` and
      `.agents/AGENTS.md` that go with them. The refresh writes the role wrappers in `.codex/agents/`, `.junie/agents/`
      and `.agents/agents/`. None of `.codex/`, `.junie/` and `.agents/` exists here yet
    - `.codex/agents/`, `.junie/agents/` and `.agents/agents/` added to the list of wrapper directories in `AGENTS.md`,
      after `.opencode/agents/` on line 23
  What this changes for the project, as read from `agentrite.json`, `AGENTS.md`, the kit's `SETUP.md` and `SANDBOX.md`
  of 9.0.0 and the host before writing:
    - Each start admits the local model server at `host.docker.internal:11434`, and gives OpenCode in the sandbox the
      host's local providers: `llamacpp`, from `~/.config/opencode/opencode.jsonc`, in OpenCode 1's shape. The server
      listens on `0.0.0.0:11434`. The container reaches the server's whole API, as any program on the host does
    - Codex is logged in once per log directory, with `codex login --device-auth` in the sandbox for a ChatGPT account,
      which the human runs. On the host, Codex reads `.codex/config.toml` and `.codex/agents/` only once the developer
      has marked the project trusted in Codex; in the sandbox it is trusted for every run. The host has Codex 0.167.0
    - Junie is given the token of `~/.config/agentrite/junie-token`, which exists with mode 600, at each start, so there
      is no login in the sandbox. A run of Junie rings no bell
    - Antigravity CLI is logged in once per log directory, with `./sandbox.sh --in-place agy`, which the human runs. Its
      telemetry is turned off in the account, with `/config` in an interactive `agy`
    - The image holds the harnesses `harnesses` names, so the first start after the move also installs Codex, Junie and
      Antigravity CLI
    - Every role `agentrite.json` names is the kit's own, so none has a name 9.0.0 reserves for an agent of Codex, Junie
      or Antigravity CLI
  Not checked: whether the host's firewall lets the networks Compose makes reach port 11434, and a run of Codex, Junie
  or Antigravity CLI, on the host or in the sandbox. Status left at `draft` for the human's approval
- 2026-12-07T12:38:33Z [human] asked for the review-merger to be added to the project's roles as part of this move,
  since the update does not add it to an existing project by itself
- 2026-12-07T12:38:33Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, widened the work to the request. The
  work gains:
    - `roles` in `agentrite.json` gains `"review-merger": "node_modules/agentrite/roles/review-merger.md"` after the
      four, as "Updating a project to a newer kit" of the kit's `SETUP.md` gives it. `roles` holds only the kit's four
      now
    - The refresh, after that line, writes the review-merger's wrapper for each of the five harnesses, in
      `.claude/agents/`, `.opencode/agents/`, `.codex/agents/`, `.junie/agents/` and `.agents/agents/`, committed with
      the move
  The review-merger merges the reviews of several reviewers into one. No command requires it, and `AGENTS.md` holds no
  list of roles, so nothing else changes. Not checked: a run of the review-merger. Status left at `draft` for the
  human's approval
- 2026-12-07T13:46:35Z [human] approved the record. The status is `approved`
- 2026-12-07T13:47:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on the branch
  `task-0002-move-to-agentrite-9-0-0`. The status is `in-progress`
- 2026-12-07T13:47:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, did the work of this record on the
  host. `a305c61` moves `agentrite` to `^9.0.0`; the `refresh` after the install changed no tracked file and wrote
  `.git/hooks/pre-commit`. `3971a49` changes `agentrite.json` and `AGENTS.md` as the record says and adds what
  `npx agentrite init` and `npx agentrite refresh` then wrote: the wrappers, `.codex/config.toml`, `.junie/AGENTS.md`,
  `.agents/AGENTS.md` and the review-merger line of `.agentrite/instructions.md`. On `3971a49`, `npm test` passed 62
  tests in 3 suites, and `npm run test:e2e` and `npm run check-changes` passed. Concern, left unchanged as outside this
  record: `AGENTS.md` still speaks of four roles, as the text `init` of 9.0.0 prints does, while `agentrite.json` now
  names five. Not checked: a start of the sandbox, the image build, the logins, the reach of the model server on port
  11434, and a run of Codex, Junie, Antigravity CLI or the review-merger. The unit waits for the human's start of the
  sandbox and for a review
- 2026-12-07T13:51:01Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at
  `8b4b3de897933faa334cea06ba1a559cee474b36` for merging as a full review. Returned `C1`. The findings are in
  `.reviews/0002-move-to-agentrite-9-0-0/review-2026-12-07T135101Z-openai-gpt-6.md`. All 62 unit tests, the end-to-end
  suite and the change check passed. Sandbox startup, image build, harness logins and runtime behavior, and model-server
  reachability were unverified
- 2026-12-07T13:54:33Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at
  `b57f43401e02fa702d2d3cfdea600fd1e0d45be2` for merging as a full review. Returned `C1`. The findings are in
  `.reviews/0002-move-to-agentrite-9-0-0/review-2026-12-07T135407Z-google-gemini-4-neon.md`. All 62 unit tests, the
  end-to-end suite, the change check and the Markdown wrap check passed. Did not verify sandbox startup, the Debian 13
  image build, harness logins or runtime behavior, model-server reachability on port 11434, or a run of the
  review-merger
- 2026-12-07T13:59:40Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `b57f43401e02fa702d2d3cfdea600fd1e0d45be2` into one. Returned `C1`. Blocking findings: none. The merged review is
  `.reviews/0002-move-to-agentrite-9-0-0/merged-2026-12-07T135939Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-07T135101Z-openai-gpt-6.md` and `review-2026-12-07T135407Z-google-gemini-4-neon.md`. No source
  review was left out
- 2026-12-07T14:00:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `C1` of the merged review
  in `6ea88a1`, as the human agreed: `AGENTS.md` no longer gives a number of roles. On `6ea88a1`, `npm test` passed 62
  tests in 3 suites, and `npm run test:e2e` and `npm run check-changes` passed. The human reports having started the
  sandbox and logged in to Codex and Antigravity CLI, which this session did not observe. The unit waits for a review of
  the fix
- 2026-12-07T14:02:26Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `c16dd107d30eb96d22871950a5fc2a5a1006e0d8` as a delta review from `b57f43401e02fa702d2d3cfdea600fd1e0d45be2`. Returned
  no findings. Blocking findings: none. The findings are in
  `.reviews/0002-move-to-agentrite-9-0-0/review-2026-12-07T140210Z-openai-gpt-6-2-sol.md`. All 62 unit tests, the
  end-to-end suite and the change check passed. Did not independently verify sandbox startup, the image build, harness
  logins or runtime behavior, model-server reachability, or a run of the review-merger
- 2026-12-07T14:03:02Z [human] set the unit to implemented, on the review at `c16dd107d30eb96d22871950a5fc2a5a1006e0d8`.
  The status is `implemented`

## Amendments
