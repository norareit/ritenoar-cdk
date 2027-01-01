---
kind: feature
status: implemented
timestamp: 2027-01-01T22:32:36Z
---

# Static site construct

## Log

- 2027-01-01T22:05:25Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote the spec. The status is `draft`
- 2027-01-01T22:16:39Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, revised the spec after the human
  decided to keep one other domain rather than a list: the decision gives its reasoning, and the list is item 3 of
  "Beyond the request"
- 2027-01-01T22:24:24Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `f2d05f2`. Returned `F1`, `F2`, `F3`, `F4` and `F5`. The findings are in
  `.reviews/0004-static-site-construct/spec-review-2027-01-01T222406Z-openai-gpt-6.3-astra.md`. Could not check scope
  against the original request, which was unavailable.
- 2027-01-01T22:26:48Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, accepted and corrected `F1`, `F2`,
  `F3`, `F4` and `F5` in the spec, after the human asked the specifier to process the findings and to bring back only
  those that need a decision. `F1` and `F3` follow what the existing site stacks do
- 2027-01-01T22:28:45Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `3dadf64` as a delta from `f2d05f2`. No findings. The review is in
  `.reviews/0004-static-site-construct/spec-review-2027-01-01T222831Z-openai-gpt-6.3-astra.md`.
- 2027-01-01T22:29:09Z [human] approved the spec. The status is `approved`
- 2027-01-01T22:32:12Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote the plan. It raises the lower
  bound of the `aws-cdk-lib` peer range from 2.150.0 to 2.156.0, the first version with the bucket origin the construct
  needs
- 2027-01-01T22:32:37Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2027-01-01T22:35:12Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan. At `c09566f`,
  before the construct, `test/static-site.test.ts` failed on the missing export of `StaticSite` while the 85 other tests
  passed, and the end-to-end test failed to compile its app
- 2027-01-01T22:35:13Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, at `4856df2`, after `npm ci` and
  in a shell without AWS credentials, `npm test` passed 103 tests, and `npm run test:e2e` and `npm run check-changes`
  passed. `git diff origin/master` showed no change to `edge`, `src/security-headers.ts` or
  `test/clean-urls-function.test.ts`. Nothing was deployed, so the behavior of the site on CloudFront itself is not
  verified
- 2027-01-01T22:38:29Z [Claude Code, anthropic/claude-opus-5-6] as the reviewer, reviewed the unit at `adfcb86` for
  merging, as a full review. Returned `S1`, `P1`, `C1` and `C2`. The findings are in
  `.reviews/0004-static-site-construct/review-2027-01-01T223826Z-anthropic-claude-opus-5-6.md`. Nothing was deployed, so
  did not verify how CloudFront answers, among it which response headers policy the 404 page gets for a missing file
  that matches `immutablePaths`
- 2027-01-01T22:39:21Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `adfcb869911065800a828bee22ce09529f965e48` for merging as a full review. Returned `S1`, `S2`, `C1` and `C2`. The
  findings are in `.reviews/0004-static-site-construct/review-2027-01-01T223854Z-openai-gpt-6.2-sol.md`. Did not verify
  live CloudFront behavior or repeat the pre-implementation end-to-end run.
- 2027-01-01T22:39:24Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `adfcb869911065800a828bee22ce09529f965e48` for merging as a full review. Returned `S1`, `C1`, `C2` and `C3`. The
  findings are in `.reviews/0004-static-site-construct/review-2027-01-01T223851Z-openai-gpt-6.3-astra.md`. Did not
  verify a live AWS deployment or migration.
- 2027-01-01T22:39:59Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `adfcb86` into one. Returned `S1`, `S2`, `P1`, `C1` and `C2`. Blocking findings: `S2`, `P1`, `C1`, `C2`. The merged
  review is `.reviews/0004-static-site-construct/merged-2027-01-01T223959Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2027-01-01T223826Z-anthropic-claude-opus-5-6.md`,
  `review-2027-01-01T223854Z-openai-gpt-6.2-sol.md` and `review-2027-01-01T223851Z-openai-gpt-6.3-astra.md`. None was
  left out
- 2027-01-01T22:42:00Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1`, `C1` and `C2` by
  the definition of the orchestrator, and fixed them. The plan gains the tasks of "Review round 1" for these and for the
  README's statement of the limits behind `S2` and `P1`
- 2027-01-01T22:42:00Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`: none, the
  finding is about the types of the tests, which no run of them shows. `npx tsc --noEmit` passes with the `any` types
  gone
- 2027-01-01T22:42:00Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C2`: none, the
  helper is test code whose callers passed it fresh templates, so no test failed by it
- 2027-01-01T22:42:00Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, proposed to decline `S2`:
  CloudFront picks the behavior by the path the viewer asks for, and requirement 4 sends a page's viewer to its clean
  URL, which a pattern ending in `.html` does not match. Covering it would take new machinery on every site, such as a
  function on the viewer responses or cache headers set at upload, for HTML pages whose URL changes with their content,
  and a pattern such as `/releases/*` already serves them. The README states the limit, and requirement 8 stays false
  for such a pattern unless the human accepts the limit
- 2027-01-01T22:42:01Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, proposed to decline `P1`: the two
  smaller exports behave as before, and requirement 16 says no more. `StaticSite` needs `aws-cdk-lib` 2.156.0: with
  2.155.0 installed the built package loads and `S3BucketOrigin` is undefined. A package has one peer range, so keeping
  `^2.150.0` would declare versions on which `StaticSite` fails, and need a version check of its own. A site below the
  bound updates `aws-cdk-lib`, as the README now says. The human has not agreed to the higher bound yet
- 2027-01-01T22:42:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, at `bf32e01`, `npm test` passed
  103 tests, and `npm run test:e2e` and `npm run check-changes` passed
- 2027-01-01T22:44:52Z [human] decided the proposed decline of `S2`: declined
- 2027-01-01T22:44:52Z [human] decided the proposed decline of `P1`: declined
- 2027-01-01T22:46:44Z [Claude Code, anthropic/claude-opus-5-6] as the reviewer, reviewed the unit at `aa044c7` for
  merging, as a delta review from `adfcb86`. Returned `C3`. The findings are in
  `.reviews/0004-static-site-construct/review-2027-01-01T224643Z-anthropic-claude-opus-5-6.md`. Nothing was deployed, so
  did not verify how CloudFront answers, among it which response headers policy the 404 page gets for a missing file
  that matches `immutablePaths`
- 2027-01-01T22:47:17Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `aa044c72a0e3f4873e2f4eb55578086b972d93ba` for merging as a delta review from
  `adfcb869911065800a828bee22ce09529f965e48`. Returned `S1`. The findings are in
  `.reviews/0004-static-site-construct/review-2027-01-01T224652Z-openai-gpt-6.2-sol.md`. Did not verify live CloudFront
  behavior or a migration in AWS.
- 2027-01-01T22:47:23Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `aa044c72a0e3f4873e2f4eb55578086b972d93ba` for merging as a delta review from `adfcb86`. Returned `S1` and `C1`. The
  findings are in `.reviews/0004-static-site-construct/review-2027-01-01T224650Z-openai-gpt-6.3-astra.md`. A Jest worker
  was killed before the static site tests ran. Those 18 tests passed separately in band. Did not verify live AWS
  behavior.
- 2027-01-01T22:47:51Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `aa044c7` into one. Returned `S1` and `C1`. Blocking findings: `C1`. The merged review is
  `.reviews/0004-static-site-construct/merged-2027-01-01T224751Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2027-01-01T224643Z-anthropic-claude-opus-5-6.md`, `review-2027-01-01T224652Z-openai-gpt-6.2-sol.md` and
  `review-2027-01-01T224650Z-openai-gpt-6.3-astra.md`. None was left out
- 2027-01-01T22:49:06Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1` and `C1` of the
  review at `aa044c7` by the definition of the orchestrator, and fixed them. The plan gains the tasks of "Review round
  2"
- 2027-01-01T22:49:06Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`: at
  `cdda8cc`, without the fix, a temporary line in `test/static-site.test.ts` that reads `Propertiez` of a resource
  `withoutMetadata` returns passed `npx tsc --noEmit`. With the fix `tsc` rejected it. The line was not committed
- 2027-01-01T22:49:07Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, at `35a7f6b`, `npm test` passed
  103 tests, and `npm run test:e2e` and `npm run check-changes` passed
- 2027-01-01T22:50:00Z [Claude Code, anthropic/claude-opus-5-6] as the reviewer, reviewed the unit at `8e59d9e` for
  merging, as a delta review from `aa044c7`. Returned no findings. The review is in
  `.reviews/0004-static-site-construct/review-2027-01-01T225000Z-anthropic-claude-opus-5-6.md`. Nothing was deployed, so
  did not verify how CloudFront answers, among it which response headers policy the 404 page gets for a missing file
  that matches `immutablePaths`
- 2027-01-01T22:50:08Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `8e59d9eda814621d8d44c85dce7e9699103d630e` for merging as a delta review from `aa044c7`. No findings. The review is in
  `.reviews/0004-static-site-construct/review-2027-01-01T224950Z-openai-gpt-6.3-astra.md`. Did not verify a live AWS
  deployment or migration.
- 2027-01-01T22:50:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `8e59d9eda814621d8d44c85dce7e9699103d630e` for merging as a delta review from
  `aa044c72a0e3f4873e2f4eb55578086b972d93ba`. No findings. The review is in
  `.reviews/0004-static-site-construct/review-2027-01-01T225005Z-openai-gpt-6.2-sol.md`. Did not verify live CloudFront
  behavior or a migration in AWS.
- 2027-01-01T22:50:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `8e59d9e` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0004-static-site-construct/merged-2027-01-01T225034Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2027-01-01T225000Z-anthropic-claude-opus-5-6.md`, `review-2027-01-01T224950Z-openai-gpt-6.3-astra.md` and
  `review-2027-01-01T225005Z-openai-gpt-6.2-sol.md`. None was left out
- 2027-01-01T22:57:57Z [human] set the unit to implemented, on the review at `8e59d9e`. The status is `implemented`

## Amendments
