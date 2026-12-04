#!/usr/bin/env node
/**
 * Generates src/api-client from doc/openapi.yaml (openapi-typescript-codegen).
 *
 * The generator splits and joins its output on os.EOL. On Windows ("\r\n") it
 * finds no line breaks in the "\n" template output, so nested types and
 * method parameters lose their indentation and the client differs from a
 * generation on Linux. Forcing os.EOL to "\n" makes the output identical on
 * all systems – CI checks that the committed client matches a fresh generation.
 */

import os from 'node:os';
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

Object.defineProperty(os, 'EOL', { value: '\n' });

const require = createRequire(import.meta.url);
const { generate } = require('openapi-typescript-codegen');

const __dirname = dirname(fileURLToPath(import.meta.url));

await generate({
  input: join(__dirname, '../../doc/openapi.yaml'),
  output: join(__dirname, '../src/api-client'),
  httpClient: 'axios',
});
console.log('✓ API client generated');
