import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const contractsDir = join(root, 'docs', 'contracts');

function read(relativePath) {
  return readFileSync(join(root, relativePath), 'utf8');
}

function openApiDocuments() {
  return readdirSync(contractsDir)
    .filter((name) => name.startsWith('openapi-') && name.endsWith('.yaml'))
    .map((name) => ({ name, content: readFileSync(join(contractsDir, name), 'utf8') }));
}

function openApiPaths(content) {
  return [...content.matchAll(/^ {2}(\/api\/[^\s:]+):/gm)].map((match) => match[1]);
}

function eventNamesFromContracts() {
  const source = read('src/packages/contracts/src/index.ts');
  const block = source.match(/EVENT_NAMES\s*=\s*\{([\s\S]*?)\}\s*as const/);
  assert.ok(block, 'EVENT_NAMES block must exist in @libtrack/contracts');
  return [...block[1].matchAll(/:\s*'([a-z._]+)'/g)].map((match) => match[1]);
}

test('all seven service OpenAPI contracts exist and declare OpenAPI 3 paths', () => {
  const documents = openApiDocuments();
  assert.equal(documents.length, 7, 'expected seven OpenAPI contracts (C1-C7)');
  for (const { name, content } of documents) {
    assert.match(content, /^openapi:\s*3\./m, `${name} must declare OpenAPI 3.x`);
    assert.match(content, /^\s*title:\s*LibTrack/m, `${name} must name the LibTrack service`);
  }
});

test('Next.js BFF rewrites are backed by paths in OpenAPI contracts', () => {
  const nextConfig = read('src/apps/web/next.config.mjs');
  const rewritePrefixes = [...nextConfig.matchAll(/source:\s*'(\/api\/[^']+)'/g)].map((match) =>
    match[1].replace(':path*', ''),
  );
  assert.ok(rewritePrefixes.length >= 10, 'expected BFF rewrite rules for all service groups');

  const paths = openApiDocuments().flatMap(({ content }) => openApiPaths(content));
  for (const prefix of rewritePrefixes) {
    assert.ok(
      paths.some((path) => path.startsWith(prefix)),
      `no OpenAPI path documents the rewritten prefix ${prefix}`,
    );
  }
});

test('all protected contracts reference bearer JWT security and standard error responses', () => {
  for (const { name, content } of openApiDocuments()) {
    assert.match(content, /bearerAuth:/, `${name} must define/use bearerAuth`);
    assert.match(content, /"401":/, `${name} must document HTTP 401`);
    assert.match(content, /"403":/, `${name} must document HTTP 403`);
  }
});

test('AsyncAPI documents every event in EVENT_NAMES with producers, consumers and payloads', () => {
  const asyncApi = readFileSync(join(contractsDir, 'asyncapi-events.yaml'), 'utf8');
  assert.match(asyncApi, /^asyncapi:\s*['"]?2\.6\.0['"]?/m);
  assert.match(asyncApi, /libtrack:events/, 'stream key must be documented');
  assert.match(asyncApi, /Redis Streams|Redis stream/i);

  const eventNames = eventNamesFromContracts();
  assert.ok(eventNames.length >= 8, 'expected at least eight domain events');
  for (const eventName of eventNames) {
    assert.ok(
      asyncApi.includes(`name: ${eventName}`),
      `AsyncAPI must include message for ${eventName}`,
    );
    assert.ok(
      asyncApi.includes(`const: ${eventName}`),
      `AsyncAPI envelope schema must constrain type ${eventName}`,
    );
  }

  const services = [
    'auth-service',
    'patron-service',
    'catalog-service',
    'circulation-service',
    'fine-service',
    'notification-service',
    'report-service',
  ];
  for (const service of services) {
    if (asyncApi.includes(service)) continue;
    assert.fail(`AsyncAPI should reference service ${service} in its envelope/contract`);
  }

  const producers = [...asyncApi.matchAll(/x-producers:\s*\[([^\]]+)\]/g)].flatMap((match) =>
    match[1].split(',').map((value) => value.trim()),
  );
  assert.ok(producers.includes('patron-service'));
  assert.ok(producers.includes('circulation-service'));
  assert.ok(producers.includes('fine-service'));
});

test('report contract exposes CSV, PDF and XLSX exports', () => {
  const reportContract = openApiDocuments().find(({ name }) => name === 'openapi-report.yaml');
  assert.ok(reportContract, 'openapi-report.yaml must exist');
  assert.match(reportContract.content, /enum:\s*\[csv,\s*pdf,\s*xlsx\]/);
  assert.match(reportContract.content, /application\/pdf:/);
  assert.match(
    reportContract.content,
    /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet:/,
  );
});
