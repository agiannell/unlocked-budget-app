// @vitest-environment node
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import * as cdk from 'aws-cdk-lib/core';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { CloudAssembly } from 'aws-cdk-lib/cx-api';
import { API_PATHS, SITE_DOMAIN, UnlockedStack } from '../lib/unlocked-stack';

afterAll(() => CloudAssembly.cleanupTemporaryDirectories());

// A stand-in for build/, so the tests don't need a frontend build.
const webDist = mkdtempSync(path.join(tmpdir(), 'unlocked-web-'));
writeFileSync(path.join(webDist, 'index.html'), '<!doctype html>');

// A fake account: with no cached context CDK substitutes a dummy hosted zone,
// so nothing here touches AWS.
function synth(aliasRecords: boolean) {
  const app = new cdk.App({ context: { webDist } });
  const stack = new UnlockedStack(app, 'UnlockedStack', {
    env: { account: '111111111111', region: 'us-west-2' },
    aliasRecords,
  });
  return Template.fromStack(stack);
}

const template = synth(false);

describe('database', () => {
  it('keeps the DSQL cluster if the stack is deleted', () => {
    template.hasResource('AWS::DSQL::Cluster', {
      DeletionPolicy: 'Retain',
      Properties: Match.objectLike({ DeletionProtectionEnabled: true }),
    });
  });
});

describe('site', () => {
  it('serves the app on its own domain', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({ Aliases: [SITE_DOMAIN] }),
    });
  });

  it('sends every API path to the API without caching', () => {
    const [distribution] = Object.values(template.findResources('AWS::CloudFront::Distribution'));
    const behaviors = distribution.Properties.DistributionConfig.CacheBehaviors;

    expect(behaviors.map((behavior: { PathPattern: string }) => behavior.PathPattern).sort()).toEqual([...API_PATHS].sort());
    for (const behavior of behaviors) {
      expect(behavior.AllowedMethods).toContain('POST');
      expect(behavior.FunctionAssociations).toBeUndefined();
    }
  });
});

describe('DNS', () => {
  it('leaves the hand-made record alone until cutover', () => {
    template.resourceCountIs('AWS::Route53::RecordSet', 0);
  });

  it('points the domain at CloudFront after cutover', () => {
    const cutover = synth(true);

    cutover.resourceCountIs('AWS::Route53::RecordSet', 2);
    cutover.hasResourceProperties('AWS::Route53::RecordSet', { Name: `${SITE_DOMAIN}.`, Type: 'AAAA' });
  });
});
