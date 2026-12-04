import { readFileSync } from 'fs';
import { join } from 'path';
import { load } from 'js-yaml';
import type { OpenAPIObject } from '@nestjs/swagger';

/** Location of the API contract (relative to the working directory, like the mail templates). */
export const API_CONTRACT_PATH = join(process.cwd(), 'doc', 'openapi.yaml');

/**
 * Loads doc/openapi.yaml – the single source of the API contract. The
 * frontend client is generated from it, the contract test keeps it in sync
 * with the controllers, and Swagger UI serves it.
 *
 * `servers` is dropped so Swagger UI sends requests to the origin it is
 * served from (instead of the localhost URL used for client generation).
 */
export function loadApiContract(path = API_CONTRACT_PATH): OpenAPIObject {
  const contract = load(readFileSync(path, 'utf8')) as OpenAPIObject;
  if (!contract || typeof contract !== 'object' || !contract.paths) {
    throw new Error(`${path} is not an OpenAPI document`);
  }
  delete contract.servers;
  return contract;
}
