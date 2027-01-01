import { CfnOutput, RemovalPolicy } from 'aws-cdk-lib';
import { ICertificate } from 'aws-cdk-lib/aws-certificatemanager';
import {
  BehaviorOptions,
  Distribution,
  FunctionEventType,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { ARecord, HostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { HttpsRedirect } from 'aws-cdk-lib/aws-route53-patterns';
import { CloudFrontTarget } from 'aws-cdk-lib/aws-route53-targets';
import { BlockPublicAccess, Bucket } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, Source } from 'aws-cdk-lib/aws-s3-deployment';
import { Construct } from 'constructs';
import { CleanUrlsFunction } from './clean-urls-function';
import { checkHostName } from './host-name';
import { securityHeadersBehavior } from './security-headers';

export interface StaticSiteProps {
  /** The domain of the site, such as `example.com`. `www.` followed by it redirects to it. */
  readonly domainName: string;
  /**
   * A certificate in `us-east-1` that covers the domain, the other domain when one is given, and the `www.` of each.
   */
  readonly certificate: ICertificate;
  /** The directory with the site's files, among them `index.html` and `404.html`. Everything in it is public. */
  readonly filesDirectory: string;
  /** Another domain that, with its `www.`, redirects to the site. Nothing is redirected when it is left out. */
  readonly redirectDomainName?: string;
  /**
   * Path patterns of files whose URL changes with their content, such as `/fonts/*.woff2`, which browsers may keep for
   * a year. No file is kept so when it is left out.
   */
  readonly immutablePaths?: string[];
}

/**
 * A whole static site: a private bucket with the files, the distribution in front of it, the upload of the files, the
 * DNS records and the outputs `DistributionId` and `DistributionDomain`. Give it the id `Default` so that CDK leaves
 * its id out of the logical IDs.
 */
export class StaticSite extends Construct {
  constructor(scope: Construct, id: string, props: StaticSiteProps) {
    const { domainName, certificate, filesDirectory, redirectDomainName, immutablePaths = [] } = props;
    checkHostName('StaticSite: domainName', domainName);
    if (redirectDomainName !== undefined) {
      checkHostName('StaticSite: redirectDomainName', redirectDomainName);
    }
    super(scope, id);

    // The ids of the constructs below are part of the package's contract: renaming one replaces a live resource in
    // every site that uses this construct.
    const bucket = new Bucket(this, 'SiteBucket', {
      versioned: true,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.RETAIN,
    });
    const distribution = this.distribution(bucket, domainName, certificate, immutablePaths);
    new BucketDeployment(this, 'DeployWebsite', {
      sources: [Source.asset(filesDirectory)],
      destinationBucket: bucket,
      distribution,
      distributionPaths: ['/*'],
    });
    this.aliasRecords(distribution, domainName);
    if (redirectDomainName !== undefined) {
      this.redirect(redirectDomainName, domainName, certificate);
    }
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'DistributionDomain', { value: distribution.distributionDomainName });
  }

  private distribution(
    bucket: Bucket,
    domainName: string,
    certificate: ICertificate,
    immutablePaths: string[],
  ): Distribution {
    const cleanUrls = new CleanUrlsFunction(this, 'CleanUrls', { canonicalHost: domainName, securityHeaders: true });
    const pages: BehaviorOptions = {
      origin: S3BucketOrigin.withOriginAccessControl(bucket),
      viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      functionAssociations: [{ function: cleanUrls, eventType: FunctionEventType.VIEWER_REQUEST }],
      responseHeadersPolicy: new ResponseHeadersPolicy(this, 'SecurityHeaders', { securityHeadersBehavior }),
    };
    return new Distribution(this, 'Distribution', {
      domainNames: [domainName, `www.${domainName}`],
      certificate,
      defaultRootObject: 'index.html',
      // The bucket answers 403 for a missing file, since CloudFront may read its objects but not list them.
      errorResponses: [403, 404].map((httpStatus) => ({
        httpStatus,
        responseHttpStatus: 404,
        responsePagePath: '/404.html',
      })),
      defaultBehavior: pages,
      additionalBehaviors: this.immutableBehaviors(pages, immutablePaths),
    });
  }

  private immutableBehaviors(pages: BehaviorOptions, paths: string[]): Record<string, BehaviorOptions> {
    if (paths.length === 0) {
      return {};
    }
    const responseHeadersPolicy = new ResponseHeadersPolicy(this, 'FontCaching', {
      securityHeadersBehavior,
      customHeadersBehavior: {
        customHeaders: [{ header: 'Cache-Control', value: 'public, max-age=31536000, immutable', override: true }],
      },
    });
    return Object.fromEntries(paths.map((path) => [path, { ...pages, responseHeadersPolicy }]));
  }

  private aliasRecords(distribution: Distribution, domainName: string): void {
    const zone = HostedZone.fromLookup(this, 'HostedZone', { domainName });
    const target = RecordTarget.fromAlias(new CloudFrontTarget(distribution));
    new ARecord(this, 'AliasRecord', { zone, recordName: domainName, target });
    new ARecord(this, 'WwwAliasRecord', { zone, recordName: `www.${domainName}`, target });
  }

  private redirect(from: string, to: string, certificate: ICertificate): void {
    new HttpsRedirect(this, 'Redirect', {
      zone: HostedZone.fromLookup(this, 'RedirectHostedZone', { domainName: from }),
      recordNames: [from, `www.${from}`],
      targetDomain: to,
      certificate,
    });
  }
}
