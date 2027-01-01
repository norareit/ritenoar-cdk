# Redirects stay on the host

## Context

The clean URLs function answers a path ending in `.html` with a redirect to the same path without it. Requirement
3.2 of unit `0001-clean-urls-and-security-headers` specified that redirect for every path that ends in `.html`, and says
nothing of a path that starts with more than one separator. This unit departs from it for such paths alone.

## Observed behavior

For a `.html` path that starts with more than one separator, the `location` of the redirect starts with them too. A
browser reads such a `location` as the name of another host, or as no valid URL.

## Expected behavior

A redirect of a `.html` path leads to a path on the host that was asked.

## Steps to reproduce

1. Run the function's handler, as the unit tests do, with the path `//a/b.html`
2. Resolve the `location` it answers against the URL of the request, as a browser does
3. The result is on the host `a`. The same happens with `/\a/b.html`

Both were reproduced with the handler of `v0.1.0`.

## Root cause

The handler uses what is left of the request's path as the whole `location`. A `location` that starts with `//` is a
reference to a host and not a path, and browsers read `\` there as `/`.

## Fix

The separators at the start of the redirect's path are made one `/`.

## Requirements

1. The `location` of a `.html` redirect starts with exactly one `/`, followed by neither `/` nor `\`, whatever the path
   of the request. The rest of the path is unchanged, so `//a/b.html` redirects to `/a/b`, `/\a/b.html` to `/a/b`,
   `//.html` to `/` and `/a//b.html` to `/a//b`
2. Every other answer of the function is what it was: the redirect of the `www.` host, the query string and security
   headers of a redirect, and the paths passed to the origin
3. Unit tests that run the function as it is deployed cover requirement 1, and resolve each `location` as a browser
   does to check that it stays on the host. They fail on the code of `v0.1.0`
4. The README says that a `.html` redirect stays on the host
5. The `version` in `package.json` is `0.1.1`

## Decisions

- **The path is normalized rather than made an absolute URL.** An absolute URL needs the host, and `canonicalHost` is
  optional. Normalizing works for every site and adds no option
- **Only the start of the path is normalized.** Separators further on cannot name a host, and changing them would
  change which file is asked for
- **Supported usage**: a site associates the function with the viewer requests of its distribution. The requirements
  hold for any path a visitor or an attacker who writes a link can make a browser send. They do not cover links in the
  site's own pages

## Non-goals

- Moving a site to the new release, which each site does in its own repository
- Redirecting or refusing a path with several separators that does not end in `.html`

## Beyond the request

None
