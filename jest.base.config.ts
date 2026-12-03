import type { Config } from '@jest/types';

// common options used by all projects
// (coverage is enabled via CLI flags; thresholds would belong in the root config)
const baseConfig: Config.InitialOptions = {
  preset: 'ts-jest',
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],
  clearMocks: true,
};

export default baseConfig;
