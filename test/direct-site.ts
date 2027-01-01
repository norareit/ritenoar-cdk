// A site held directly in a stack, as the stacks are that move to `StaticSite`. It writes every setting out by itself
// rather than taking any from `src/static-site.ts`, so that a test comparing the two templates means something.
import { CfnOutput, RemovalPolicy, Stack } from 'aws-cdk-lib';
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
import { CleanUrlsFunction, securityHeadersBehavior } from '../src';

export interface DirectSiteSettings {
  readonly certificate: ICertificate;
  readonly filesDirectory: string;
  readonly redirectDomainName?: string;
  readonly immutablePaths?: string[];
}

export function addDirectSite(stack: Stack, settings: DirectSiteSettings): void {
  const { certificate, filesDirectory, redirectDomainName, immutablePaths = [] } = settings;
  const bucket = new Bucket(stack, 'SiteBucket', {
    versioned: true,
    blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
    removalPolicy: RemovalPolicy.RETAIN,
  });
  const cleanUrls = new CleanUrlsFunction(stack, 'CleanUrls', {
    canonicalHost: 'example.com',
    securityHeaders: true,
  });
  const pageBehavior: BehaviorOptions = {
    origin: S3BucketOrigin.withOriginAccessControl(bucket),
    viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    functionAssociations: [{ function: cleanUrls, eventType: FunctionEventType.VIEWER_REQUEST }],
    responseHeadersPolicy: new ResponseHeadersPolicy(stack, 'SecurityHeaders', { securityHeadersBehavior }),
  };
  const distribution = new Distribution(stack, 'Distribution', {
    domainNames: ['example.com', 'www.example.com'],
    certificate,
    defaultRootObject: 'index.html',
    errorResponses: [
      { httpStatus: 403, responseHttpStatus: 404, responsePagePath: '/404.html' },
      { httpStatus: 404, responseHttpStatus: 404, responsePagePath: '/404.html' },
    ],
    defaultBehavior: pageBehavior,
    additionalBehaviors: immutableBehaviors(stack, pageBehavior, immutablePaths),
  });
  new BucketDeployment(stack, 'DeployWebsite', {
    sources: [Source.asset(filesDirectory)],
    destinationBucket: bucket,
    distribution,
    distributionPaths: ['/*'],
  });
  const zone = HostedZone.fromLookup(stack, 'HostedZone', { domainName: 'example.com' });
  const target = RecordTarget.fromAlias(new CloudFrontTarget(distribution));
  new ARecord(stack, 'AliasRecord', { zone, recordName: 'example.com', target });
  new ARecord(stack, 'WwwAliasRecord', { zone, recordName: 'www.example.com', target });
  if (redirectDomainName !== undefined) {
    new HttpsRedirect(stack, 'Redirect', {
      zone: HostedZone.fromLookup(stack, 'RedirectHostedZone', { domainName: redirectDomainName }),
      recordNames: [redirectDomainName, `www.${redirectDomainName}`],
      targetDomain: 'example.com',
      certificate,
    });
  }
  new CfnOutput(stack, 'DistributionId', { value: distribution.distributionId });
  new CfnOutput(stack, 'DistributionDomain', { value: distribution.distributionDomainName });
}

function immutableBehaviors(
  stack: Stack,
  pageBehavior: BehaviorOptions,
  immutablePaths: string[],
): Record<string, BehaviorOptions> {
  if (immutablePaths.length === 0) {
    return {};
  }
  const responseHeadersPolicy = new ResponseHeadersPolicy(stack, 'FontCaching', {
    securityHeadersBehavior,
    customHeadersBehavior: {
      customHeaders: [{ header: 'Cache-Control', value: 'public, max-age=31536000, immutable', override: true }],
    },
  });
  return Object.fromEntries(immutablePaths.map((path) => [path, { ...pageBehavior, responseHeadersPolicy }]));
}
