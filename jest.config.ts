// Jest config for the backend (frontend tests run with vitest: `npm run test:frontend`).
//
// Everything lives in this one file on purpose: since Node 22.18 Node loads
// .ts config files itself (type stripping, ESM rules), and relative imports
// without file extension – like a shared base config – fail there.
import type { Config } from '@jest/types';

// common options of all projects (coverage is enabled via CLI flags)
const base: Config.InitialOptions = {
  preset: 'ts-jest',
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],
  clearMocks: true,
  rootDir: 'src',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/../tests/setupBackend.ts'],
};

const config: Config.InitialOptions = {
  testEnvironment: 'node', // default for root, avoids jest requiring jsdom module
  projects: [
    {
      ...base,
      displayName: 'backend-unit',
      testRegex: '/__tests__/unit/.*\\.(test|spec)\\.tsx?$',
      testPathIgnorePatterns: ['/node_modules/'],
    },
    {
      ...base,
      displayName: 'backend-integ',
      testRegex: '/__tests__/integration/.*\\.(test|spec)\\.tsx?$',
      testPathIgnorePatterns: ['/node_modules/', '/__tests__/integration/ensure-indexes.spec.ts$'],
    },
  ],
};

export default config;
