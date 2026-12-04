import 'reflect-metadata';
import { readFileSync } from 'fs';
import { join } from 'path';
import { load } from 'js-yaml';
import { Test } from '@nestjs/testing';
import { INestApplication, RequestMethod } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { METHOD_METADATA, PATH_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { RouteParamtypes } from '@nestjs/common/enums/route-paramtypes.enum';
import { getMetadataStorage, ValidationTypes } from 'class-validator';
import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * doc/openapi.yaml is the API contract: the frontend client is generated
 * from it and Swagger UI serves it. This test fails when the backend and
 * the contract drift apart:
 *  - every route of a controller must be documented, and every documented
 *    operation must exist
 *  - for routes with a DTO body, the documented request body must have
 *    exactly the DTO's fields, with the same required fields
 *    (the global ValidationPipe drops undocumented fields silently)
 */

jest.setTimeout(60000);

type Spec = {
  paths: Record<string, Record<string, any>>;
  components?: { schemas?: Record<string, any> };
};

/** a class (controller or DTO) */
type Ctor = abstract new (...args: never[]) => unknown;

type Route = { op: string; method: string; path: string; body?: Ctor };

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function joinPath(...parts: string[]) {
  const path = '/' + parts.map((p) => p.replace(/^\/+|\/+$/g, '')).filter(Boolean).join('/');
  return path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
}

/** all controller routes with their @Body() class, read from Nest's metadata */
function collectRoutes(app: INestApplication): Route[] {
  const routes: Route[] = [];
  for (const mod of app.get(ModulesContainer).values()) {
    for (const wrapper of mod.controllers.values()) {
      const ctrl = wrapper.metatype as Ctor;
      const base: string = Reflect.getMetadata(PATH_METADATA, ctrl) ?? '';
      for (const name of Object.getOwnPropertyNames(ctrl.prototype)) {
        const handler = ctrl.prototype[name];
        if (name === 'constructor' || typeof handler !== 'function') continue;
        const sub = Reflect.getMetadata(PATH_METADATA, handler);
        const reqMethod: RequestMethod | undefined = Reflect.getMetadata(METHOD_METADATA, handler);
        if (sub === undefined || reqMethod === undefined) continue;

        const method = RequestMethod[reqMethod].toLowerCase();
        const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, ctrl, name) ?? {};
        const bodyKey = Object.keys(args).find((k) => k.split(':')[0] === String(RouteParamtypes.BODY));
        const paramTypes: Ctor[] = Reflect.getMetadata('design:paramtypes', ctrl.prototype, name) ?? [];
        const body = bodyKey !== undefined ? paramTypes[args[bodyKey].index] : undefined;

        for (const p of Array.isArray(sub) ? sub : [sub]) {
          const path = joinPath(base, p);
          routes.push({ op: `${method.toUpperCase()} ${path}`, method, path, body });
        }
      }
    }
  }
  return routes;
}

/** validated fields of a DTO class (incl. inherited / PartialType) */
function dtoFields(cls: Ctor): { fields: string[]; required: string[] } | null {
  if (!cls || [Object, String, Number, Boolean, Array].includes(cls as any)) return null;
  const metas = getMetadataStorage().getTargetValidationMetadatas(cls, '', true, false);
  if (!metas.length) return null;
  const fields = [...new Set(metas.map((m) => m.propertyName))].sort();
  const optional = new Set(
    metas.filter((m) => m.type === ValidationTypes.CONDITIONAL_VALIDATION).map((m) => m.propertyName),
  );
  return { fields, required: fields.filter((f) => !optional.has(f)) };
}

function resolveSchema(spec: Spec, schema: any): { properties: Record<string, any>; required: string[] } {
  if (!schema) return { properties: {}, required: [] };
  if (schema.$ref) {
    const name = String(schema.$ref).split('/').pop()!;
    return resolveSchema(spec, spec.components?.schemas?.[name]);
  }
  if (schema.allOf) {
    const parts = schema.allOf.map((s: any) => resolveSchema(spec, s));
    return {
      properties: Object.assign({}, ...parts.map((p: any) => p.properties)),
      required: parts.flatMap((p: any) => p.required),
    };
  }
  return { properties: schema.properties ?? {}, required: schema.required ?? [] };
}

describe('API contract (doc/openapi.yaml)', () => {
  let mongod: MongoMemoryServer;
  let app: INestApplication;
  let routes: Route[];
  let spec: Spec;
  let documented: string[];

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    const { AppModule } = await import('../../app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    routes = collectRoutes(app);
    spec = load(readFileSync(join(__dirname, '../../../doc/openapi.yaml'), 'utf8')) as Spec;
    documented = Object.entries(spec.paths).flatMap(([path, item]) =>
      Object.keys(item)
        .filter((m) => HTTP_METHODS.includes(m))
        .map((m) => `${m.toUpperCase()} ${path}`),
    );
  });

  afterAll(async () => {
    await app?.close();
    await mongod?.stop();
  });

  it('finds the controller routes', () => {
    expect(routes.length).toBeGreaterThan(40);
  });

  it('documents every backend route', () => {
    const missing = routes.map((r) => r.op).filter((op) => !documented.includes(op));
    expect(missing).toEqual([]);
  });

  it('documents no operation the backend does not have', () => {
    const ops = routes.map((r) => r.op);
    expect(documented.filter((op) => !ops.includes(op))).toEqual([]);
  });

  it('documents request bodies with exactly the DTO fields', () => {
    const problems: string[] = [];
    for (const route of routes) {
      const dto = route.body && dtoFields(route.body);
      if (!dto) continue;
      const op = spec.paths[route.path]?.[route.method];
      if (!op) continue; // reported by the route test

      const schema = op.requestBody?.content?.['application/json']?.schema;
      if (!schema) {
        problems.push(`${route.op}: no JSON request body documented (${route.body!.name})`);
        continue;
      }
      const doc = resolveSchema(spec, schema);
      const docFields = Object.keys(doc.properties).sort();
      const notDocumented = dto.fields.filter((f) => !docFields.includes(f));
      const notAccepted = docFields.filter((f) => !dto.fields.includes(f));
      const requiredDiff = [
        ...dto.required.filter((f) => !doc.required.includes(f)).map((f) => `${f} required in DTO`),
        ...doc.required.filter((f) => !dto.required.includes(f)).map((f) => `${f} required in contract`),
      ];
      if (notDocumented.length) problems.push(`${route.op}: not documented: ${notDocumented.join(', ')}`);
      if (notAccepted.length) problems.push(`${route.op}: documented but dropped by validation: ${notAccepted.join(', ')}`);
      if (requiredDiff.length) problems.push(`${route.op}: ${requiredDiff.join(', ')}`);
    }
    expect(problems).toEqual([]);
  });
});
