---
kind: bug
status: implemented
timestamp: 2027-01-01T22:05:24Z
---

# Redirects stay on the host

## Log

- 2027-01-01T22:05:25Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote the spec. The status is `draft`
- 2027-01-01T22:09:18Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `e3cb4bb00229245011b3fa443ded47b16b3a817b`. Finding F1 is in
  `.reviews/0003-redirects-stay-on-the-host/spec-review-2027-01-01T220907Z-openai-gpt-6.3-astra.md`. The original
  request was unavailable, so scope against it could not be checked
- 2027-01-01T22:09:53Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, processed the spec review of
  `e3cb4bb00229245011b3fa443ded47b16b3a817b`, as the human asked. F1 is accepted: the context of `spec.md` now says that
  requirement 3.2 of unit 0001 covers every path that ends in `.html`, and that this unit departs from it only for a
  path that starts with more than one separator. No requirement changed. The status stays `draft`
- 2027-01-01T22:10:36Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `d2e676420ebebb114e4195a90798d8c3a1d3eaf4` as a delta from `e3cb4bb00229245011b3fa443ded47b16b3a817b`. No findings.
  The review is in `.reviews/0003-redirects-stay-on-the-host/spec-review-2027-01-01T221024Z-openai-gpt-6.3-astra.md`
- 2027-01-01T22:10:48Z [human] approved the spec. The status is `approved`
- 2027-01-01T22:13:01Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`. The status stays
  `approved`
- 2027-01-01T22:13:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2027-01-01T22:13:54Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, saw the regression tests fail
  without the fix: at `e1a2c85`, `npm test` reported 16 failed and 69 passed, all failures in
  `test/clean-urls-function.test.ts`, the first seven new `.html` paths and the query string test in each of the two
  runs of the `describe.each`. The tag `v0.1.0` is not in this clone; `8b2ee22` is the only earlier commit that touches
  `edge/`
- 2027-01-01T22:14:19Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan. At `b1eb2c9`,
  `npm test` passed 85 of 85 tests, `npm run test:e2e` and `npm run check-changes` passed, and
  `git diff origin/master -- edge` showed a change in the `.html` branch of `handler` alone. The status stays
  `in-progress`
- 2027-01-01T22:15:38Z [Claude Code, anthropic/claude-opus-5-6] as the reviewer, reviewed the unit at `ca9c923` for
  merging, as a full review. Returned no findings. The review is in
  `.reviews/0003-redirects-stay-on-the-host/review-2027-01-01T221538Z-anthropic-claude-opus-5-6.md`. Did not verify
  against the tag `v0.1.0`, which is not in this clone, nor on the CloudFront runtime
- 2027-01-01T22:16:00Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ca9c9239f5fadd2363a0f96b85001f35dab92e18` for merging as a full review. Returned no findings. The review is in
  `.reviews/0003-redirects-stay-on-the-host/review-2027-01-01T221600Z-openai-gpt-6.2-sol.md`. Did not repeat the pre-fix
  run or verify the unavailable `v0.1.0` tag
- 2027-01-01T22:16:00Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ca9c9239f5fadd2363a0f96b85001f35dab92e18` for merging as a full review. No findings. The review is in
  `.reviews/0003-redirects-stay-on-the-host/review-2027-01-01T221540Z-openai-gpt-6.3-astra.md`. The `v0.1.0` tag was
  unavailable locally. Verified the regression failures at `e1a2c85` with `edge/` and `src/` identical to `5b48130`
- 2027-01-01T22:16:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `ca9c923` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0003-redirects-stay-on-the-host/merged-2027-01-01T221623Z-anthropic-claude-sonnet-5-6.md`, of the source
  reviews `review-2027-01-01T221538Z-anthropic-claude-opus-5-6.md`, `review-2027-01-01T221540Z-openai-gpt-6.3-astra.md`
  and `review-2027-01-01T221600Z-openai-gpt-6.2-sol.md`. None was left out
- 2027-01-01T22:18:21Z [human] set the unit to implemented, on the review at `ca9c923`. The status is `implemented`

## Amendments
