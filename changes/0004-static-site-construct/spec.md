# Static site construct

## Context

The sites that use this package each hold a near copy of the same stack: a private bucket, a distribution, the upload
of the files, DNS records and two outputs. Unit `0001-clean-urls-and-security-headers` left a construct for the whole
site out, as item 1 of its "Beyond the request", because moving a live site to it seemed to replace the site's
resources. This unit takes that item up, and its item 2, the caching of font files.

CloudFormation replaces a resource whose logical ID changes. For a distribution that fails, since two distributions
cannot hold the same domain name. CDK leaves the construct id `Default` out of logical IDs, so what a construct with
that id holds gets the IDs it would have directly in the stack. This was tried on scratch copies of four existing site
stacks, with all their constructs moved under such a construct: every logical ID, every resource definition and every
output stayed the same.

## Requirements

1. The package exports a construct `StaticSite` that makes a whole static site in the stack it is added to, from:
    1. The domain name of the site, such as `example.com`
    2. A certificate in `us-east-1` that covers every host the site answers on
    3. The directory with the site's files
    4. Optionally, one other domain that redirects to the site
    5. Optionally, path patterns of files whose URL changes with their content, such as `/fonts/*.woff2`
2. The files are in a versioned bucket that blocks all public access and is kept when the stack is deleted. Of the
   visitors' requests, only those through the distribution can read them
3. The site answers over HTTPS on its domain. HTTP is redirected to HTTPS, and `www.<domain>` to the domain
4. Pages have clean URLs as `CleanUrlsFunction` gives them, on every path of the site, and `/` is
   answered with the site's `/index.html`
5. Every answer of the site's distribution over HTTPS, redirects included, carries the security headers of
   `securityHeadersBehavior`
6. A path with no file, once the redirects of requirements 3 and 4 are followed, is answered with status 404 and the
   site's `/404.html`
7. With another domain given, that domain and its `www.` are permanently redirected to the site's domain with the path
   kept, over HTTP and HTTPS. Without it, no resource for a redirect is made
8. Files that match a pattern of requirement 1.5 are sent with `Cache-Control: public, max-age=31536000, immutable`.
   Without patterns, no resource for this is made
9. A deployment uploads the files and leaves CloudFront serving the new ones. A file that is no longer in the
   directory is removed from the site
10. Route 53 records for the domain and its `www.`, and for those of the other domain, are made in the hosted zones of
    the two domains, which the construct looks up by name
11. The stack has the outputs `DistributionId` and `DistributionDomain` when the construct has the id `Default`
12. A stack that holds the resources directly, under the construct ids of the table below, and is changed to a
    `StaticSite` with the id `Default` keeps the logical ID of each. Where its settings equal those of the construct,
    its template is the same but for metadata

    | Construct id       | What it is                                                     |
    |--------------------|----------------------------------------------------------------|
    | `SiteBucket`       | The bucket                                                     |
    | `CleanUrls`        | The clean URLs function                                        |
    | `SecurityHeaders`  | The response headers policy of pages                           |
    | `FontCaching`      | The response headers policy of the files of requirement 1.5    |
    | `Distribution`     | The distribution                                               |
    | `DeployWebsite`    | The upload of the files                                        |
    | `AliasRecord`      | The record of the domain                                       |
    | `WwwAliasRecord`   | The record of `www.`                                           |
    | `Redirect`         | The `HttpsRedirect` of the other domain                        |

13. Unit tests, which need no AWS credentials, cover requirements 2 to 12. That of requirement 12 compares the
    construct with a stack that holds the resources directly
14. The end-to-end test installs the package and synthesizes a stack with a `StaticSite`
15. The README says how a new site uses the construct and how a live site moves to it: with the id `Default`, and only
    after `cdk diff` shows no replacement of a bucket, distribution or record. Its examples, and the tests, use
    `example.com` and no account number, hosted zone ID or distribution ID
16. `CleanUrlsFunction` and `securityHeadersBehavior` are still exported and work as before
17. The `version` in `package.json` is `0.2.0`

## Decisions

- **The construct ids are part of the package's contract.** Renaming one would replace a live resource in every site
  that uses the construct, so a later change to one is a breaking change. The ids are those the existing stacks use
- **The id `Default` is used to move a site, rather than an option for logical IDs or an import into the stack.** It is
  behavior of CDK itself, adds nothing to the construct and needs no work in AWS. A new site uses it too, so that all
  sites look alike. A stack can hold one such site, which is what each stack holds
- **The security headers and `/404.html` are not optional.** One way for every site is the point of the construct. A
  site without them gains the headers, and adds a `404.html`, in its own move
- **The certificate is given, not made.** It has to be in `us-east-1`, and so in another stack than a site elsewhere
- **One other domain, not a list.** No site has two, and the single id `Redirect` keeps the existing resource. Each
  domain of a list needs an `HttpsRedirect` of its own, since one takes a single hosted zone, and so an id of its own.
  Ids by domain name lose the existing `Redirect`, which replaces a live distribution. Ids by position keep the
  distributions, but reordering the list moves a domain name from one live distribution to another, which CloudFront
  refuses while the other still holds it. A site with a second such domain adds an `HttpsRedirect` beside the construct
  in its stack
- **The redirect of the other domain need not keep the query string or carry the security headers.** It is made by the
  `HttpsRedirect` of CDK, which does neither. Another distribution with a function of its own was rejected as more to
  maintain for a domain that only forwards
- **The clean URLs function runs on the files of requirement 1.5 as well**, so that `www.` is redirected there too
- **This unit is built after `0003-redirects-stay-on-the-host`**, so that the construct never ships without that fix
- **Supported usage**: a CDK app whose owner has the hosted zones of its domains in the account they deploy to, with one
  site in a stack that names its account and region, which CDK needs to look up a hosted zone. Everything in the
  directory of files is public. The construct protects the bucket from being read or changed by visitors, and not from
  someone with access to the AWS account

## Non-goals

- Moving any site to the construct, which each site does in a unit in its own repository
- A deploy script or a check of the live site
- Records of a site's own, such as a domain verification, which its stack adds beside the construct
- A content security policy

## Beyond the request

1. **A construct for the certificate.** It would cost a second construct that validates the certificate in one or two
   hosted zones, with its own rule for logical IDs. Without it, each site keeps about 20 lines for its certificate
2. **An option for the page of a 404.** It would cost one property. Without it, a site that now answers with its
   homepage adds a `404.html`, which may be a copy of it
3. **A list of other domains.** It would cost a rule for ids, in which the first domain keeps the id `Redirect` and
   each other gets one from its name, and a warning in the README against changing which domain is first. Without it, a
   site with a second such domain adds its own `HttpsRedirect`, and a later release can still add the list without
   changing an id
