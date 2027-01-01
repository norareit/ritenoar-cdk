# Static site construct

## Approach

`src/static-site.ts` holds `StaticSite`, which extends `Construct` and makes its resources with itself as their scope,
under the ids of the table in requirement 12. Nothing in it depends on its own id: with `Default`, CDK leaves that id
out of the logical IDs by itself. Its props, `StaticSiteProps`, are:

| Prop                  | Type           | Requirement |
|-----------------------|----------------|-------------|
| `domainName`          | `string`       | 1.1         |
| `certificate`         | `ICertificate` | 1.2         |
| `filesDirectory`      | `string`       | 1.3         |
| `redirectDomainName?` | `string`       | 1.4         |
| `immutablePaths?`     | `string[]`     | 1.5         |

What the spec does not set, such as the price class, stays at the default of CDK. The construct exposes no resource as a
property, since the spec asks for none.

These points were settled by a prototype outside the repository, on `aws-cdk-lib` 2.278.0 and 2.156.0. In it, the
templates of the construct under `Default` and of the same resources directly in the stack were equal, with and without
the optional props:

- **One origin object is shared by all behaviors.** `S3BucketOrigin.withOriginAccessControl(bucket)` is called once, so
  that the distribution has one origin and one origin access control
- **Errors 403 and 404 both become the 404 page.** The bucket answers 403 for a missing file, since CloudFront may read
  its objects but not list them
- **The certificate is also passed to `HttpsRedirect`**, which otherwise makes one of its own
- **The two domain records are A records alone**, since the table names one record for each. The records of the other
  domain are those `HttpsRedirect` makes
- **The lower bound of the `aws-cdk-lib` peer range becomes 2.156.0.** `S3BucketOrigin` is undefined in 2.155.0, so
  `StaticSite` cannot work on the versions the present range `^2.150.0` starts with. `certificate` is an `ICertificate`
  and not the newer `ICertificateRef`, so that it compiles at that bound

`domainName` and `redirectDomainName` are checked as host names where they enter, with an error that names the prop. The
check is now inside `CleanUrlsFunction`, and moves to `src/host-name.ts` for both constructs to use.

The tests use `example.com` with `example.org` as the other domain. `HostedZone.fromLookup` needs a concrete account and
region but accepts any text, so the test stacks have the `env` `{ account: 'test-account', region: 'eu-west-1' }`, and
the certificate is imported from `arn:aws:acm:us-east-1:test-account:certificate/example`. Without a cached lookup, CDK
gives the zone ID `DUMMY` and lists the lookup in the `missing` of the cloud assembly's manifest, so no test needs
credentials or a zone ID. CDK prints a warning that `test-account` is not a 12-digit account, and with `HttpsRedirect`
one that `CloudFrontWebDistribution` is deprecated. Both go to stderr and fail nothing.

## Files

- `src/host-name.ts`: new, the host name check, internal to the package
- `src/clean-urls-function.ts`: uses that check
- `src/static-site.ts`: new, `StaticSite` and `StaticSiteProps`
- `src/index.ts`: exports both
- `test/deployed-handler.ts`: gains `handlerFrom`, which evaluates given function code
- `test/site/index.html`, `test/site/404.html`: new, the files the test stacks upload
- `test/direct-site.ts`: new, the resources of a site held directly in a stack
- `test/static-site.test.ts`: new, the unit tests of `StaticSite`
- `e2e/install.mjs`: a second stack, with a `StaticSite`
- `README.md`: the construct, its use, the move of a live site, the peer range and the install tag
- `package.json`, `package-lock.json`: the peer range and the version `0.2.0`

## Tasks

### Preparation, with no change of behavior

- [x] Move the `hostName` pattern and its check from `src/clean-urls-function.ts` to `src/host-name.ts` as
  `checkHostName(input: string, value: string): void`, which throws
  `<input> must be a host name such as example.com, got "<value>"`. `CleanUrlsFunction` calls it with the input
  `CleanUrlsFunction: canonicalHost`, so its message stays as it is. It is not exported from `src/index.ts` (R1, R16)
- [x] In `test/deployed-handler.ts`, extract from `deployedHandler` the evaluation of the code as
  `handlerFrom(functionCode: string): Handler`, and call it there (R13)
- [x] Run `npm test` and see every existing test pass with no test file but `test/deployed-handler.ts` changed (R16)

### Tests

- [x] Add `test/site/index.html` and `test/site/404.html`, each a minimal HTML page (R13)
- [x] Write `test/direct-site.ts` with a function that adds to a given stack, directly and without importing
  `src/static-site.ts`, every resource of the table in requirement 12 and the two outputs, with the settings of
  requirements 2 to 11 written out. It uses `CleanUrlsFunction` and `securityHeadersBehavior`, and takes whether to
  include `FontCaching` with its behaviors and `Redirect` (R12, R13)
- [x] Write `test/static-site.test.ts`, with a helper that makes the stack of the approach holding a `StaticSite` with
  the id `Default`, `domainName` `example.com`, `filesDirectory` `test/site` resolved from `__dirname`, and the
  optional props of the case. It checks:
    - [x] The site's bucket has versioning `Enabled`, all four public access blocks `true`, and `DeletionPolicy` and
      `UpdateReplacePolicy` `Retain`. Its policy has one statement, which allows `s3:GetObject` to
      `cloudfront.amazonaws.com` alone, on the condition that `AWS:SourceArn` is that of the distribution (R2)
    - [x] The distribution has the aliases `example.com` and `www.example.com` and the given certificate, and every
      behavior has `ViewerProtocolPolicy` `redirect-to-https` (R3)
    - [x] The default behavior and each behavior of `immutablePaths` associate the `CleanUrls` function with
      `viewer-request`, and `DefaultRootObject` is `index.html` (R4)
    - [x] The handler that `handlerFrom` gives for the function code of the template redirects `/a` on
      `www.example.com` to `https://example.com/a` and `/a.html` on `example.com` to `/a`, both with status 301 and the
      four security headers, and passes `/a` on `example.com` on as `/a.html` (R3, R4, R5)
    - [x] Every behavior refers to a response headers policy of the template whose `SecurityHeadersConfig` holds the
      four headers of `securityHeadersBehavior` (R5)
    - [x] `CustomErrorResponses` answers 403 and 404 each with `ResponseCode` 404 and `ResponsePagePath` `/404.html`
      (R6)
    - [x] With `redirectDomainName` `example.org`, there is a bucket with `RedirectAllRequestsTo` the host
      `example.com` over `https`, and a distribution with the aliases `example.org` and `www.example.org`, the given
      certificate and `redirect-to-https`. Without it, the template has one bucket, one distribution and two record
      sets (R7)
    - [x] With `immutablePaths` `['/fonts/*.woff2', '/assets/*']`, there is a behavior for each pattern, in that order,
      whose policy sends `Cache-Control` `public, max-age=31536000, immutable` with `Override` `true`. Without the prop,
      and with an empty list, there is one response headers policy and no `CacheBehaviors` (R8)
    - [x] The `Custom::CDKBucketDeployment` resource has the site's bucket as its destination, `Prune` `true`, the
      site's distribution and `DistributionPaths` `['/*']` (R9)
    - [x] The records of `example.com.` and `www.example.com.` are A records with the site's distribution as their
      alias target. With `redirectDomainName`, those of `example.org.` and `www.example.org.` have the redirecting
      distribution as theirs, and the `missing` of `app.synth().manifest` holds `hosted-zone` lookups for exactly
      `example.com` and `example.org` (R10)
    - [x] The outputs are exactly `DistributionId` and `DistributionDomain`, the id and the domain name of the site's
      distribution (R11)
    - [x] The whole template equals that of a stack with the same name and `env` that holds `test/direct-site.ts`, once
      `Metadata` is removed from each resource, both with the two optional props and without them (R12)
    - [x] `domainName` `https://example.com` and `redirectDomainName` `example.org/` each throw an error that starts
      with `StaticSite: domainName` and `StaticSite: redirectDomainName` and holds the value given (R1)
- [x] In `e2e/install.mjs`, write a directory with an `index.html` and a `404.html` to the scratch app, and add to
  `appSource` a second stack `StaticSite` with the `env` and the certificate of the approach and a `StaticSite` with the
  id `Default` and all props. Print the templates of both stacks as one JSON object. Keep the checks of the first stack
  as they are, and check that the second has two distributions, a `Custom::CDKBucketDeployment` and the outputs
  `DistributionId` and `DistributionDomain` (R14, R16)
- [x] Run `npm test` and see `test/static-site.test.ts` fail on the missing export, and every other test file pass
  (R13)

### The construct

- [x] Write `src/static-site.ts` with `StaticSiteProps`, each prop with a doc comment, and `StaticSite`. The comment of
  `certificate` says that it is in `us-east-1` and covers the domain, the other domain and the `www.` of each. A comment
  in the class says that the construct ids are a contract, since renaming one replaces a live resource. The constructor
  first checks `domainName`, and `redirectDomainName` when given, with `checkHostName`, and then makes (R1):
    - [x] `SiteBucket`, with `versioned`, `BlockPublicAccess.BLOCK_ALL` and `RemovalPolicy.RETAIN` (R2)
    - [x] `CleanUrls`, with `domainName` as its `canonicalHost` and `securityHeaders: true` (R3, R4, R5)
    - [x] `SecurityHeaders`, with `securityHeadersBehavior`, and, only when `immutablePaths` holds a pattern,
      `FontCaching`, with `securityHeadersBehavior` and the `Cache-Control` header of requirement 8, overriding (R5, R8)
    - [x] `Distribution`, with the domain and its `www.`, the certificate, `defaultRootObject` `index.html`, the error
      responses of the approach, and a default behavior of the shared origin, `REDIRECT_TO_HTTPS`, the function on
      `VIEWER_REQUEST` and the `SecurityHeaders` policy. Each pattern of `immutablePaths` gets the same behavior with
      the `FontCaching` policy (R3, R4, R5, R6, R8)
    - [x] `DeployWebsite`, a `BucketDeployment` of `Source.asset(filesDirectory)` to the bucket, with the distribution
      and `distributionPaths` `['/*']`. Pruning stays on, as is its default (R9)
    - [x] `AliasRecord` and `WwwAliasRecord`, A records to the distribution in the zone looked up as `HostedZone` by
      `domainName` (R10)
    - [x] Only when `redirectDomainName` is given, `Redirect`, an `HttpsRedirect` to `domainName` with the
      `recordNames` of that domain and its `www.`, the certificate and the zone looked up as `RedirectHostedZone` (R7,
      R10)
    - [x] The outputs `DistributionId` and `DistributionDomain` (R11)
- [x] Export `StaticSite` and `StaticSiteProps` from `src/index.ts`, keeping the present exports (R1, R16)
- [x] Set the `aws-cdk-lib` peer dependency to `^2.156.0` in `package.json`, run `npm install`, and check that the diff
  of `package-lock.json` holds nothing but that range. Change the range in the "Installing" section of `README.md` (R1)
- [x] Run `npm test` and see every test pass, among them that of the equal templates (R12, R13)

### Documentation and version

- [x] In "What the package holds" of `README.md`, describe `StaticSite`: what it makes, its props, what it does without
  each optional one, and that the directory of files needs an `index.html` and a `404.html` (R15)
- [x] In "Using the exports" of `README.md`, add as the first example a stack of a new site with a `StaticSite` with the
  id `Default`, and keep the two present examples for a site that makes its own distribution. The stack has the `env` of
  `process.env.CDK_DEFAULT_ACCOUNT` and a region, with the reason: the hosted zones are looked up. Say that the
  certificate is in `us-east-1` and covers every host, that a stack in another region takes it from a stack there with
  `crossRegionReferences`, that a stack holds one site with the id `Default`, and that a second redirecting domain is an
  `HttpsRedirect` beside the construct under an id other than `Redirect` (R15)
- [x] Add a section "Moving a live site" to `README.md`: the table of construct ids from requirement 12; that the stack
  replaces its own resources and its two outputs by a `StaticSite` with the id `Default`, keeping its stack name,
  certificate and own records; that the site has a `404.html`; and that it is deployed only after `cdk diff` shows no
  replacement of a bucket, distribution or record. A resource that `cdk diff` shows as replaced, or as removed and
  added, had another construct id, and the site is not deployed until that is resolved (R15)
- [x] Change the line on `npm run test:e2e` in "Developing" of `README.md` to say that it synthesizes a stack with the
  two smaller exports and one with a `StaticSite` (R14)
- [x] Check that `README.md`, `test/` and `e2e/` hold no account number, hosted zone ID or distribution ID, and no site
  domain in an example or a test other than `example.com` and the `example.org` it redirects from (R15)
- [x] Run `npm version 0.2.0 --no-git-tag-version`, check that it changes nothing but the version in `package.json` and
  the two places of `package-lock.json`, and change the tag in the install command of `README.md` to `v0.2.0` (R17)

## Review round 1

- [x] In `test/static-site.test.ts`, type the parts of the template that the tests read, with no `any`, and make
  `withoutMetadata` return a copy (`C1`, `C2`)
- [x] In `README.md`, name a changed setting as the other cause of a replacement in "Moving a live site" (`S1`), and
  state the two limits of `immutablePaths` and of the peer range (`S2`, `P1`)

## Review round 2

- [x] In `test/static-site.test.ts`, type what `withoutMetadata` returns, so that its resources are not `any` (`C1`)
- [ ] In `README.md`, say in the opening of "Moving a live site" that the construct ids keep the logical IDs and not
  the settings (`S1`)

## Verification

- [x] `npm ci` installs and builds with no error
- [x] `npm test` passes on the last commit, in a shell without AWS credentials
- [x] `npm run test:e2e` passes on the last commit
- [x] `npm run check-changes` passes on the last commit
- [x] `git diff origin/master -- edge src/security-headers.ts test/clean-urls-function.test.ts` shows no change

## Commit Points

- [x] `feature-0004 Share the host name check`: the tasks of "Preparation". Every test passes
- [x] `feature-0004 Test the static site construct`: the tasks of "Tests". Only `test/static-site.test.ts` and the
  end-to-end test fail here
- [x] `feature-0004 Add the static site construct`: the tasks of "The construct"
- [x] `feature-0004 Document the static site construct and set the version 0.2.0`: the tasks of "Documentation and
  version"
