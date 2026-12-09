#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { UnlockedStack } from '../lib/unlocked-stack';

const app = new cdk.App();

// The account comes from the deploy environment, never from source: this repo is public.
new UnlockedStack(app, 'UnlockedStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-west-2' },
  aliasRecords: app.node.tryGetContext('unlocked:aliasRecords') === true,
});
