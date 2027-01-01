# @ritenoar/cdk

What the static sites of ritenoar.com, norareit.com and agentrite.dev share in their AWS CDK infrastructure, kept
once. Each site is a private S3 bucket behind a CloudFront distribution.

## What the package holds

* `CleanUrlsFunction`, a construct for a CloudFront Function on the `cloudfront-js-2.0` runtime that a site
  associates with the viewer requests of its distribution. It answers each request as follows, first match first:
    1. With a `canonicalHost`, a request for `www.<canonicalHost>` is a 301 redirect to
       `https://<canonicalHost><path>`
    2. A path ending in `.html` is a 301 redirect to the same path without `.html` and without a final `/index`, with
       `/` in place of an empty result: `/docs/quickstart.html` to `/docs/quickstart`, `/docs/index.html` to `/docs`
       and `/index.html` to `/`. The redirect stays on the host that was asked: the separators, `/` or `\`, at the start
       of its path are made one `/`, so `//a/b.html` redirects to `/a/b`
    3. A path other than `/` whose last segment is not empty and holds no dot is passed to the origin with `.html`
       appended, so `/docs/quickstart` asks the bucket for `/docs/quickstart.html`
    4. Every other request is passed to the origin unchanged

  Both redirects keep the query string: `/oled.html?mode=smoke` redirects to `/oled?mode=smoke`, and a parameter given
  more than once or without a value is kept as it was.

  Its props are `canonicalHost`, a host name such as `example.com` that is checked when the construct is made, and
  `securityHeaders`, which is `false` when left out.
* `securityHeadersBehavior`, the `ResponseSecurityHeadersBehavior` a site gives its response headers policies. It
  holds `Strict-Transport-Security` with a `max-age` of 31536000 seconds, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: SAMEORIGIN` and `Referrer-Policy: strict-origin-when-cross-origin`, each with `override` set.

A redirect of the function is answered by the distribution itself, outside its response headers policy. With
`securityHeaders: true` each redirect therefore carries the same four headers, made from the same definition as
`securityHeadersBehavior`, so that a redirect and every other answer of a site send the same values.

* `StaticSite`, a construct for a whole static site in the stack it is added to. It makes:
    * a versioned bucket for the files that blocks all public access, is kept when the stack is deleted and that, of the
      visitors' requests, only those through the distribution can read
    * a distribution that answers on the domain and its `www.` over HTTPS, redirects HTTP to HTTPS, has the clean URLs
      and the `www.` redirect of `CleanUrlsFunction`, answers `/` with `/index.html`, sends the headers of
      `securityHeadersBehavior` with every answer over HTTPS and answers a path with no file with status 404 and
      `/404.html`
    * the upload of the files, which removes from the site a file that is no longer in the directory and leaves
      CloudFront serving the new ones
    * the Route 53 records of the domain and its `www.`, in the hosted zone of the domain, which it looks up by name
    * the outputs `DistributionId` and `DistributionDomain`, under these names when its id is `Default`

  Its props are:

  | Prop                 | What it is                                                                     |
  |----------------------|--------------------------------------------------------------------------------|
  | `domainName`         | The domain of the site, such as `example.com`                                  |
  | `certificate`        | A certificate in `us-east-1` that covers every host the site answers on        |
  | `filesDirectory`     | The directory with the site's files. Everything in it is public                |
  | `redirectDomainName` | Optional: one other domain that redirects to the site                          |
  | `immutablePaths`     | Optional: path patterns of files whose URL changes with their content          |

  The directory needs an `index.html` and a `404.html`.

  With `redirectDomainName`, that domain and its `www.` are permanently redirected to the site's domain with the path
  kept, over HTTP and HTTPS, and get records in their own hosted zone. That redirect is the `HttpsRedirect` of CDK,
  which keeps no query string and sends none of the security headers. Without the prop, no resource for a redirect is
  made.

  The files that match a pattern of `immutablePaths`, such as `/fonts/*.woff2`, are sent with
  `Cache-Control: public, max-age=31536000, immutable`. Without patterns, no resource for this is made. A pattern that
  ends in `.html` gives no page this header, since a page is requested by its clean URL. For pages, name a pattern that
  their clean URLs match, such as `/releases/*`.

## Installing

The repository is public, so a site installs it by a git tag with no credentials:

```sh
npm install github:norareit/ritenoar-cdk#v0.2.0
```

The package compiles itself when it is installed. A site keeps `aws-cdk-lib` and `constructs` as its own dependencies,
which the package takes as peer dependencies (`aws-cdk-lib` `^2.156.0` and `constructs` `^10.0.0`) and does not
install a copy of. The lower bound of `aws-cdk-lib` is that of `StaticSite`, and holds for the whole package: a site on
an older version updates `aws-cdk-lib` to take release `0.2.0` or later, also when it uses only the smaller exports.
Recent npm versions warn that the package's `prepare` script is not covered by `allowScripts`. The script still
runs.

To move a site to a newer release, change the tag in its `package.json` and run `npm install`, which updates its
lockfile. The lockfile holds the commit a tag resolved to, so `npm ci` installs that commit even if a tag is moved.

## Using the exports

A new site is a stack with one `StaticSite` with the id `Default`:

```ts
import { App, Stack } from 'aws-cdk-lib';
import { Certificate } from 'aws-cdk-lib/aws-certificatemanager';
import { StaticSite } from '@ritenoar/cdk';

const app = new App();
const stack = new Stack(app, 'Site', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
});

new StaticSite(stack, 'Default', {
  domainName: 'example.com',
  certificate: Certificate.fromCertificateArn(stack, 'Certificate', process.env.CERTIFICATE_ARN!),
  filesDirectory: 'site',
  redirectDomainName: 'example.org',
  immutablePaths: ['/fonts/*.woff2'],
});
```

* The stack names its account and region in `env`, since the hosted zones of the domains are looked up in them. Those
  zones are in the account the app deploys to
* The certificate is in `us-east-1` and covers every host: the domain, the other domain and the `www.` of each. A stack
  in another region takes it from a stack in `us-east-1`, with `crossRegionReferences: true` on both stacks
* A stack holds one site with the id `Default`. CDK leaves that id out of logical IDs, so a second would collide with it
* A second redirecting domain is an `HttpsRedirect` of `aws-cdk-lib/aws-route53-patterns` beside the construct, under
  an id other than `Redirect`

A site that makes its own distribution uses the two smaller exports. With security headers and a canonical host:

```ts
import { Distribution, FunctionEventType, ResponseHeadersPolicy } from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { CleanUrlsFunction, securityHeadersBehavior } from '@ritenoar/cdk';

const cleanUrls = new CleanUrlsFunction(this, 'CleanUrls', {
  canonicalHost: 'example.com',
  securityHeaders: true,
});

new Distribution(this, 'Distribution', {
  defaultBehavior: {
    origin: S3BucketOrigin.withOriginAccessControl(bucket),
    functionAssociations: [{ function: cleanUrls, eventType: FunctionEventType.VIEWER_REQUEST }],
    responseHeadersPolicy: new ResponseHeadersPolicy(this, 'Headers', { securityHeadersBehavior }),
  },
});
```

A site with neither:

```ts
import { Distribution, FunctionEventType } from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { CleanUrlsFunction } from '@ritenoar/cdk';

new Distribution(this, 'Distribution', {
  defaultBehavior: {
    origin: S3BucketOrigin.withOriginAccessControl(bucket),
    functionAssociations: [
      { function: new CleanUrlsFunction(this, 'CleanUrls'), eventType: FunctionEventType.VIEWER_REQUEST },
    ],
  },
});
```

## Moving a live site

A stack that holds the resources of a site directly keeps their logical IDs when it moves to `StaticSite`, as long as
it holds them under the construct ids below. The ids do not keep the settings: a resource with a setting that differs
from the construct's and that cannot be changed in place is replaced all the same.

| Construct id      | What it is                                          |
|-------------------|-----------------------------------------------------|
| `SiteBucket`      | The bucket                                          |
| `CleanUrls`       | The clean URLs function                             |
| `SecurityHeaders` | The response headers policy of pages                |
| `FontCaching`     | The response headers policy of the immutable files  |
| `Distribution`    | The distribution                                    |
| `DeployWebsite`   | The upload of the files                             |
| `AliasRecord`     | The record of the domain                            |
| `WwwAliasRecord`  | The record of `www.`                                |
| `Redirect`        | The `HttpsRedirect` of the other domain             |

1. Replace the stack's own resources and its two outputs by a `StaticSite` with the id `Default`. Keep the stack name,
   the certificate and the records of the site's own, such as a domain verification
2. Make sure the directory of files has a `404.html`
3. Run `cdk diff`, and deploy only after it shows no replacement of a bucket, distribution or record

A resource that `cdk diff` shows as replaced, or as removed and added, had another construct id, or, when it is shown as
replaced, a setting that differs from the construct's and that cannot be changed in place, such as a `bucketName`. Do
not deploy the site until that is resolved. These ids are part of the package's contract, and a release that changed one
would be a breaking change.

## Releasing

A release is a git tag `v<version>` on a commit whose `package.json` holds that version. A unit sets the new `version`
in `package.json`. Once it is merged, the tag `v<version>` is made on the merge commit on `master` and pushed with
`git push origin v<version>`. A tag is not moved once pushed. The first release is `v0.1.0`.

## Developing

* `npm ci` installs the dependencies and builds the package through `prepare`
* `npm test` runs the unit tests
* `npm run test:e2e` installs the committed `HEAD` into a scratch CDK app and synthesizes a stack with the two smaller
  exports and one with a `StaticSite`
* `npm run check-changes` checks the change records
