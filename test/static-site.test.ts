import { App, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { Certificate } from 'aws-cdk-lib/aws-certificatemanager';
import { join } from 'path';
import { StaticSite, StaticSiteProps } from '../src';
import { DeployedFunction, FunctionEvent, handlerFrom, Redirect } from './deployed-handler';
import { addDirectSite } from './direct-site';

const certificateArn = 'arn:aws:acm:us-east-1:test-account:certificate/example';
const filesDirectory = join(__dirname, 'site');
const withEverything = { redirectDomainName: 'example.org', immutablePaths: ['/fonts/*.woff2', '/assets/*'] };

type Options = Partial<StaticSiteProps>;

interface Reference {
  Ref: string;
}

interface Behavior {
  PathPattern?: string;
  ViewerProtocolPolicy: string;
  FunctionAssociations?: unknown;
  ResponseHeadersPolicyId: Reference;
}

interface DistributionConfig {
  Aliases: string[];
  ViewerCertificate: { AcmCertificateArn: string };
  DefaultRootObject?: string;
  CustomErrorResponses?: unknown;
  DefaultCacheBehavior: Behavior;
  CacheBehaviors?: Behavior[];
}

/** The properties the tests read, by the type of the resource that holds them. */
interface Properties {
  'AWS::CloudFront::Distribution': { DistributionConfig: DistributionConfig };
  'AWS::CloudFront::Function': DeployedFunction['Properties'];
  'AWS::CloudFront::ResponseHeadersPolicy': {
    ResponseHeadersPolicyConfig: { SecurityHeadersConfig: unknown; CustomHeadersConfig?: { Items: unknown } };
  };
  'AWS::Route53::RecordSet': { Name: string; Type: string; AliasTarget?: { DNSName: unknown } };
  'AWS::S3::Bucket': {
    VersioningConfiguration?: unknown;
    PublicAccessBlockConfiguration?: unknown;
    WebsiteConfiguration?: { RedirectAllRequestsTo?: unknown };
  };
  'AWS::S3::BucketPolicy': {
    Bucket: Reference;
    PolicyDocument: { Statement: { Condition: { StringEquals: Record<string, unknown> } }[] };
  };
  'Custom::CDKBucketDeployment': Record<string, unknown>;
}

interface Resource<Type extends keyof Properties = keyof Properties> {
  Type: Type;
  Properties: Properties[Type];
  Metadata?: unknown;
  DeletionPolicy?: string;
  UpdateReplacePolicy?: string;
}

interface SynthesizedTemplate {
  Resources: Record<string, Resource>;
  Outputs?: Record<string, unknown>;
}

function stackWith(add: (stack: Stack) => void) {
  const app = new App();
  const stack = new Stack(app, 'Site', { env: { account: 'test-account', region: 'eu-west-1' } });
  add(stack);
  return { app, template: Template.fromStack(stack).toJSON() as SynthesizedTemplate };
}

function importCertificate(stack: Stack) {
  return Certificate.fromCertificateArn(stack, 'Certificate', certificateArn);
}

function siteWith(options: Options = {}) {
  return stackWith((stack) => {
    new StaticSite(stack, 'Default', {
      domainName: 'example.com',
      certificate: importCertificate(stack),
      filesDirectory,
      ...options,
    });
  });
}

function ofType<Type extends keyof Properties>(
  template: SynthesizedTemplate,
  type: Type,
): [string, Resource<Type>][] {
  const resources = Object.entries(template.Resources);
  return resources.filter((entry): entry is [string, Resource<Type>] => entry[1].Type === type);
}

function distributionFor(template: SynthesizedTemplate, alias: string) {
  const found = ofType(template, 'AWS::CloudFront::Distribution').find(([, resource]) =>
    resource.Properties.DistributionConfig.Aliases.includes(alias),
  );
  if (!found) {
    throw new Error(`no distribution with the alias ${alias}`);
  }
  const [id, resource] = found;
  return { id, config: resource.Properties.DistributionConfig };
}

function behaviorsOf(template: SynthesizedTemplate): Behavior[] {
  const { config } = distributionFor(template, 'example.com');
  return [config.DefaultCacheBehavior, ...(config.CacheBehaviors ?? [])];
}

function siteBucketOf(template: SynthesizedTemplate) {
  return ofType(template, 'AWS::S3::Bucket').find(([id]) => id.startsWith('SiteBucket'))!;
}

function policyOf(template: SynthesizedTemplate, behavior: Behavior) {
  const policies = new Map(ofType(template, 'AWS::CloudFront::ResponseHeadersPolicy'));
  return policies.get(behavior.ResponseHeadersPolicyId.Ref)!.Properties.ResponseHeadersPolicyConfig;
}

function withoutMetadata(template: SynthesizedTemplate): SynthesizedTemplate {
  const resources = Object.entries(template.Resources).map(
    ([id, { Metadata, ...resource }]) => [id, resource] as const,
  );
  return { ...template, Resources: Object.fromEntries(resources) };
}

describe('StaticSite', () => {
  const { app, template } = siteWith(withEverything);
  const plain = siteWith().template;
  const site = distributionFor(template, 'example.com');

  test('keeps the files in a versioned, private, retained bucket that only its distribution reads', () => {
    const [bucketId, bucket] = siteBucketOf(template);
    const policies = ofType(template, 'AWS::S3::BucketPolicy').filter(
      ([, policy]) => policy.Properties.Bucket.Ref === bucketId,
    );

    expect(bucket.Properties.VersioningConfiguration).toEqual({ Status: 'Enabled' });
    expect(bucket.Properties.PublicAccessBlockConfiguration).toEqual({
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    });
    expect(bucket.DeletionPolicy).toBe('Retain');
    expect(bucket.UpdateReplacePolicy).toBe('Retain');
    expect(policies).toHaveLength(1);
    const statements = policies[0][1].Properties.PolicyDocument.Statement;
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatchObject({
      Effect: 'Allow',
      Action: 's3:GetObject',
      Principal: { Service: 'cloudfront.amazonaws.com' },
    });
    expect(Object.keys(statements[0].Condition.StringEquals)).toEqual(['AWS:SourceArn']);
    expect(JSON.stringify(statements[0].Condition.StringEquals['AWS:SourceArn'])).toContain(`{"Ref":"${site.id}"}`);
  });

  test('answers on the domain and its www. over HTTPS, redirecting HTTP', () => {
    expect(site.config.Aliases).toEqual(['example.com', 'www.example.com']);
    expect(site.config.ViewerCertificate.AcmCertificateArn).toBe(certificateArn);
    expect(behaviorsOf(template).map((behavior) => behavior.ViewerProtocolPolicy)).toEqual(
      Array(3).fill('redirect-to-https'),
    );
  });

  test('runs the clean URLs function on every path and answers / with /index.html', () => {
    const [[functionId]] = ofType(template, 'AWS::CloudFront::Function');

    expect(site.config.DefaultRootObject).toBe('index.html');
    for (const behavior of behaviorsOf(template)) {
      expect(behavior.FunctionAssociations).toEqual([
        { EventType: 'viewer-request', FunctionARN: { 'Fn::GetAtt': [functionId, 'FunctionARN'] } },
      ]);
    }
  });

  test('deploys a function with clean URLs, the www. redirect and the security headers', () => {
    const [[, resource]] = ofType(template, 'AWS::CloudFront::Function');
    const handler = handlerFrom(resource.Properties.FunctionCode);
    const request = (uri: string, host: string): FunctionEvent => ({
      request: { uri, headers: { host: { value: host } }, querystring: {} },
    });
    const securityHeaders = {
      'strict-transport-security': { value: 'max-age=31536000' },
      'x-content-type-options': { value: 'nosniff' },
      'x-frame-options': { value: 'SAMEORIGIN' },
      'referrer-policy': { value: 'strict-origin-when-cross-origin' },
    };

    for (const [uri, host, location] of [
      ['/a', 'www.example.com', 'https://example.com/a'],
      ['/a.html', 'example.com', '/a'],
    ]) {
      const redirect = handler(request(uri, host)) as Redirect;

      expect(redirect.statusCode).toBe(301);
      expect(redirect.headers).toEqual({ location: { value: location }, ...securityHeaders });
    }
    expect(handler(request('/a', 'example.com'))).toMatchObject({ uri: '/a.html' });
  });

  test('sends the security headers on every behavior', () => {
    for (const behavior of behaviorsOf(template)) {
      expect(policyOf(template, behavior).SecurityHeadersConfig).toEqual({
        StrictTransportSecurity: { AccessControlMaxAgeSec: 31536000, Override: true },
        ContentTypeOptions: { Override: true },
        FrameOptions: { FrameOption: 'SAMEORIGIN', Override: true },
        ReferrerPolicy: { ReferrerPolicy: 'strict-origin-when-cross-origin', Override: true },
      });
    }
  });

  test('answers a missing file with status 404 and /404.html', () => {
    expect(site.config.CustomErrorResponses).toEqual([
      { ErrorCode: 403, ResponseCode: 404, ResponsePagePath: '/404.html' },
      { ErrorCode: 404, ResponseCode: 404, ResponsePagePath: '/404.html' },
    ]);
  });

  test('redirects the other domain and its www. to the domain over HTTPS', () => {
    const redirect = distributionFor(template, 'example.org');
    const redirecting = ofType(template, 'AWS::S3::Bucket').filter(
      ([, bucket]) => bucket.Properties.WebsiteConfiguration?.RedirectAllRequestsTo,
    );

    expect(redirecting).toHaveLength(1);
    expect(redirecting[0][1].Properties.WebsiteConfiguration?.RedirectAllRequestsTo).toEqual({
      HostName: 'example.com',
      Protocol: 'https',
    });
    expect(redirect.config.Aliases).toEqual(['example.org', 'www.example.org']);
    expect(redirect.config.ViewerCertificate.AcmCertificateArn).toBe(certificateArn);
    expect(redirect.config.DefaultCacheBehavior.ViewerProtocolPolicy).toBe('redirect-to-https');
  });

  test('makes no resource for a redirect without another domain', () => {
    expect(ofType(plain, 'AWS::S3::Bucket')).toHaveLength(1);
    expect(ofType(plain, 'AWS::CloudFront::Distribution')).toHaveLength(1);
    expect(ofType(plain, 'AWS::Route53::RecordSet')).toHaveLength(2);
  });

  test('sends the files of each pattern as immutable', () => {
    const behaviors = site.config.CacheBehaviors!;

    expect(behaviors.map((behavior) => behavior.PathPattern)).toEqual(withEverything.immutablePaths);
    for (const behavior of behaviors) {
      expect(policyOf(template, behavior).CustomHeadersConfig?.Items).toEqual([
        { Header: 'Cache-Control', Value: 'public, max-age=31536000, immutable', Override: true },
      ]);
    }
  });

  test.each([
    ['without patterns', plain],
    ['with an empty list of patterns', siteWith({ immutablePaths: [] }).template],
  ])('makes no resource for immutable files %s', (_case, without) => {
    expect(ofType(without, 'AWS::CloudFront::ResponseHeadersPolicy')).toHaveLength(1);
    expect(distributionFor(without, 'example.com').config.CacheBehaviors).toBeUndefined();
  });

  test('uploads the directory, removes what is gone from it and invalidates every path', () => {
    const [[, deployment]] = ofType(template, 'Custom::CDKBucketDeployment');

    expect(deployment.Properties).toMatchObject({
      DestinationBucketName: { Ref: siteBucketOf(template)[0] },
      Prune: true,
      DistributionId: { Ref: site.id },
      DistributionPaths: ['/*'],
    });
  });

  test('makes the records of both domains in the zones looked up by name', () => {
    const records = ofType(template, 'AWS::Route53::RecordSet').map(([, record]) => record.Properties);
    const targetOf = (name: string) =>
      records.find((record) => record.Name === name && record.Type === 'A')?.AliasTarget?.DNSName;
    const domainNameOf = (id: string) => ({ 'Fn::GetAtt': [id, 'DomainName'] });
    const redirect = distributionFor(template, 'example.org');
    const lookups = app.synth().manifest.missing ?? [];

    expect(targetOf('example.com.')).toEqual(domainNameOf(site.id));
    expect(targetOf('www.example.com.')).toEqual(domainNameOf(site.id));
    expect(targetOf('example.org.')).toEqual(domainNameOf(redirect.id));
    expect(targetOf('www.example.org.')).toEqual(domainNameOf(redirect.id));
    expect(lookups.map((lookup) => lookup.provider)).toEqual(['hosted-zone', 'hosted-zone']);
    expect(lookups.map((lookup) => (lookup.props as { domainName?: string }).domainName).sort()).toEqual([
      'example.com',
      'example.org',
    ]);
  });

  test('outputs the id and the domain name of the distribution', () => {
    expect(template.Outputs).toEqual({
      DistributionId: { Value: { Ref: site.id } },
      DistributionDomain: { Value: { 'Fn::GetAtt': [site.id, 'DomainName'] } },
    });
  });

  test.each([
    ['with', withEverything],
    ['without', {}],
  ])('synthesizes the template of a stack that holds the resources directly, %s the optional props', (_case, options) => {
    const direct = stackWith((stack) =>
      addDirectSite(stack, { certificate: importCertificate(stack), filesDirectory, ...options }),
    ).template;

    expect(withoutMetadata(siteWith(options).template)).toEqual(withoutMetadata(direct));
  });

  test.each([
    ['domainName', { domainName: 'https://example.com' }, 'https://example.com'],
    ['redirectDomainName', { redirectDomainName: 'example.org/' }, 'example.org/'],
  ])('rejects a %s that is no host name', (prop, options, value) => {
    expect(() => siteWith(options)).toThrow(`StaticSite: ${prop} must be a host name such as example.com, got "${value}"`);
  });
});
