# Redirects stay on the host

## Approach

The `.html` branch of `handler` in `edge/clean-urls.js` builds the path of the redirect by removing `.html` and then a
final `/index`. What is left is the path the spec speaks of, so the separators at its start are normalized last, after
both removals:

```js
// Browsers read \ as /, and a location that starts with two of them as the name of another host.
var path = stripped.replace(/^[\/\\]*/, '/');
```

The `*` also matches an empty start, so an empty result becomes `/`. This replaces the present
`stripped.length === 0 ? '/' : stripped`, rather than standing next to it. Normalizing before the removals would be a
different rule: `/\index.html` would lead to `/` and not to `/index`, which changes more than the start of the path.

The normalization stays in the `.html` branch and out of `redirect`, which the `www.` redirect also calls with an
absolute URL. That redirect names its host itself and is not changed.

The tests go in `test/clean-urls-function.test.ts`, in the `describe.each` that runs the deployed handler both with
and without props, and use its helpers `requestFor`, `redirectOf` and `locationOf`. They resolve a `location` with
Node's global `URL`, which follows the same URL standard as browsers, against the URL of the request.

The install command in the README names the tag of the current release, so it moves to `v0.1.1` with the version. The
sentence that the first release is `v0.1.0` stays.

## Files

- `test/clean-urls-function.test.ts`: the regression tests, and tests that pin the answers that do not change
- `edge/clean-urls.js`: the normalization in the `.html` branch of `handler`
- `README.md`: the `.html` rule, and the tag in the install command
- `package.json`, `package-lock.json`: the version `0.1.1`

## Tasks

### Tests

- [ ] In the `describe.each` of `test/clean-urls-function.test.ts`, add a `test.each` that checks, for each path below,
  that the answer has `statusCode` 301, that its `location` is the one given, and that
  `new URL(location, requestUrl).host` is `example.com`, where `requestUrl` is `https://example.com` followed by the
  path (R1, R3):
    - `//a/b.html` to `/a/b`
    - `/\a/b.html` to `/a/b`
    - `///a/b.html` to `/a/b`
    - `/\/a/b.html` to `/a/b`
    - `//a/index.html` to `/a`
    - `/\index.html` to `/index`
    - `//.html` to `/`
    - `/a//b.html` to `/a//b`, which pins existing behavior
- [ ] In the same `describe.each`, add a test that `//a/b.html` with the `querystring` `{ mode: { value: 'smoke' } }`
  redirects to `/a/b?mode=smoke` (R1, R2)
- [ ] Add the case `//a/b` passed to the origin as `//a/b.html` to the existing `test.each` of paths passed to the
  origin, and `//a/b.css` to that of paths passed on unchanged (R2)
- [ ] In `CleanUrlsFunction host redirect`, add the case `//a/b.html` to `https://example.com//a/b.html` to the
  existing `test.each` (R2)
- [ ] Run `npm test` on the unchanged `edge/clean-urls.js`, which is that of `v0.1.0`. In each of the two runs of the
  `describe.each`, the first seven paths of the first task and the query string test fail. Every other test passes,
  the case `/a//b.html` and the cases of the two tasks before this one among them (R3)

### The fix

- [ ] In the `.html` branch of `handler` in `edge/clean-urls.js`, normalize the start of `stripped` as the approach
  gives it, with its comment, in place of the check for an empty result, and pass the normalized path followed by the
  query string to `redirect`. Run `npm test` and see every test pass (R1, R2)

### Documentation and version

- [ ] In `README.md`, add to rule 2 of `CleanUrlsFunction` that the redirect stays on the host that was asked: the
  separators, `/` or `\`, at the start of its path are made one `/`, so `//a/b.html` redirects to `/a/b` (R4)
- [ ] Run `npm version 0.1.1 --no-git-tag-version`, which sets the version in `package.json` and in both places of
  `package-lock.json` that hold it, and check that the diff of the two files holds nothing else (R5)
- [ ] In `README.md`, change the tag in the install command to `v0.1.1`, the version this unit sets, and leave the
  sentence on the first release as it is (R5)

## Verification

- [ ] `npm test` passes on the last commit
- [ ] `npm run test:e2e` passes on the last commit
- [ ] `npm run check-changes` passes on the last commit
- [ ] `git diff origin/master -- edge` shows a change in the `.html` branch of `handler` alone

## Commit Points

- [ ] `bugfix-0003 Test that redirects stay on the host`: the tasks of "Tests". Only the tests the last of them names
  fail here
- [ ] `bugfix-0003 Keep redirects on the host`: the task of "The fix"
- [ ] `bugfix-0003 Document the redirect and set the version 0.1.1`: the tasks of "Documentation and version"
