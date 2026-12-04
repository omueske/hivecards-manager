// root jest config that delegates to per-project configs
// (frontend tests run with vitest: `npm run test:frontend`)
import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
  testEnvironment: 'node', // default for root, avoids jest requiring jsdom module
  projects: ['<rootDir>/jest.backend-unit.config.ts', '<rootDir>/jest.backend-integ.config.ts'],
};

export default config;
