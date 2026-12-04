import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { loadApiContract } from '../../common/api-contract';

describe('loadApiContract', () => {
  it('loads doc/openapi.yaml without the localhost server entry', () => {
    const contract = loadApiContract();
    expect(contract.openapi).toMatch(/^3\./);
    expect(Object.keys(contract.paths)).toContain('/api/v1/hives');
    expect(contract.servers).toBeUndefined();
  });

  it('rejects files that are not OpenAPI documents', () => {
    const dir = mkdtempSync(join(tmpdir(), 'contract-'));
    const file = join(dir, 'broken.yaml');
    writeFileSync(file, 'just: text\n');
    expect(() => loadApiContract(file)).toThrow('is not an OpenAPI document');
  });
});
