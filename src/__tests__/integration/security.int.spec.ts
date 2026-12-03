import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthModule } from '../../auth/auth.module';
import { HiveModule } from '../../hives/hives.module';
import { InspectionsModule } from '../../inspections/inspections.module';
import { ApiariesModule } from '../../apiaries/apiaries.module';
import { QueensModule } from '../../queens/queens.module';
import { BestandsbuchModule } from '../../bestandsbuch/bestandsbuch.module';
import { MailService } from '../../mail/mail.service';
import { UserDocument } from '../../auth/schemas/user.schema';
import { configureApp } from '../../common/configure-app';

jest.setTimeout(30000);

/** Extracts the hc_refresh cookie value from a supertest response. */
function refreshCookie(res: request.Response): string {
  const raw = ([] as string[]).concat(res.headers['set-cookie'] ?? []);
  const cookie = raw.find((c) => c.startsWith('hc_refresh='));
  if (!cookie) throw new Error('no refresh cookie set');
  return cookie.split(';')[0];
}

describe('Security hardening (integration)', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let userModel: Model<UserDocument>;
  const password = 'pass1234';

  async function createUser(email: string, role: 'user' | 'admin' = 'user') {
    await request(app.getHttpServer()).post('/api/v1/auth/register').send({ email, password }).expect(201);
    await userModel.updateOne({ email }, { emailVerified: true, role }).exec();
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(201);
    const user = await userModel.findOne({ email }).lean().exec();
    return { token: login.body.accessToken as string, cookie: refreshCookie(login), id: String(user!._id) };
  }

  async function createApiary(token: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/apiaries')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Stand' })
      .expect(201);
    return String(res.body.id);
  }

  async function createHive(token: string, hiveNumber = 'H-1'): Promise<string> {
    const apiaryId = await createApiary(token);
    const res = await request(app.getHttpServer())
      .post('/api/v1/hives')
      .set('Authorization', `Bearer ${token}`)
      .send({ hiveNumber, apiaryId })
      .expect(201);
    return String(res.body.id);
  }

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(mongod.getUri()),
        AuthModule,
        HiveModule,
        InspectionsModule,
        ApiariesModule,
        QueensModule,
        BestandsbuchModule,
      ],
    })
      .overrideProvider(MailService)
      .useValue({
        sendVerificationEmail: jest.fn().mockResolvedValue(null),
        sendPasswordResetEmail: jest.fn().mockResolvedValue(null),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    userModel = app.get<Model<UserDocument>>(getModelToken('User'));
  });

  afterAll(async () => {
    if (app) await app.close();
    if (mongod) await mongod.stop();
  });

  it('returns 401 without token and rejects refresh tokens as bearer tokens', async () => {
    const { cookie } = await createUser(`bearer+${Date.now()}@example.com`);
    await request(app.getHttpServer()).get('/api/v1/hives').expect(401);

    const refreshToken = cookie.split('=')[1];
    await request(app.getHttpServer())
      .get('/api/v1/hives')
      .set('Authorization', `Bearer ${refreshToken}`)
      .expect(401);
  });

  it('rejects registration with a too short password', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: `short+${Date.now()}@example.com`, password: 'short' })
      .expect(400);
  });

  it('strips userId from update payloads (no mass assignment)', async () => {
    const owner = await createUser(`owner+${Date.now()}@example.com`);
    const hiveId = await createHive(owner.token);

    const updated = await request(app.getHttpServer())
      .put(`/api/v1/hives/${hiveId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ notes: 'ok', userId: 'someone-else' })
      .expect(200);
    expect(updated.body.userId).toBe(owner.id);
    expect(updated.body.notes).toBe('ok');
  });

  it('validates update payload types', async () => {
    const owner = await createUser(`types+${Date.now()}@example.com`);
    const created = { body: { id: await createHive(owner.token, 'H-2') } };

    await request(app.getHttpServer())
      .put(`/api/v1/hives/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ frameCount: 'many' })
      .expect(400);

    // unlinking the apiary via null is still allowed
    await request(app.getHttpServer())
      .put(`/api/v1/hives/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ apiaryId: null })
      .expect(200);
  });

  it('maps malformed ids to 400 instead of 500', async () => {
    const owner = await createUser(`ids+${Date.now()}@example.com`);
    await request(app.getHttpServer())
      .get('/api/v1/hives/not-an-id')
      .set('Authorization', `Bearer ${owner.token}`)
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/inspections')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ hiveId: 'not-an-id', date: '2026-01-01' })
      .expect(400);
  });

  it('takes the role from the database on refresh (demoted admin loses admin)', async () => {
    const admin = await createUser(`demote+${Date.now()}@example.com`, 'admin');
    await request(app.getHttpServer())
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    await userModel.updateOne({ _id: admin.id }, { role: 'user' }).exec();
    const refreshed = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [admin.cookie])
      .expect(201);
    await request(app.getHttpServer())
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${refreshed.body.accessToken}`)
      .expect(403);
  });

  it('invalidates the refresh token on logout', async () => {
    const user = await createUser(`logout+${Date.now()}@example.com`);
    await request(app.getHttpServer()).post('/api/v1/auth/logout').set('Cookie', [user.cookie]).expect(201);
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [user.cookie])
      .expect(204);
    expect(res.body).toEqual({});
  });

  it('does not allow refresh for deleted users', async () => {
    const user = await createUser(`deleted+${Date.now()}@example.com`);
    await userModel.deleteOne({ _id: user.id }).exec();
    await request(app.getHttpServer()).post('/api/v1/auth/refresh').set('Cookie', [user.cookie]).expect(204);
  });

  it('rate limits auth endpoints', async () => {
    // throttling is skipped under NODE_ENV=test; enable it for this test only
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 12; i++) {
        const res = await request(app.getHttpServer())
          .post('/api/v1/auth/forgot-password')
          .send({ email: 'nobody@example.com' });
        statuses.push(res.status);
      }
      expect(statuses.slice(0, 10).every((s) => s === 201)).toBe(true);
      expect(statuses[11]).toBe(429);
    } finally {
      process.env.NODE_ENV = prev;
    }
  });

  it('requires the current password to change the password', async () => {
    const user = await createUser(`pw+${Date.now()}@example.com`);
    await request(app.getHttpServer())
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ password: 'newpass123' })
      .expect(400);
    await request(app.getHttpServer())
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ password: 'newpass123', currentPassword: 'wrong-password' })
      .expect(400);
    const ok = await request(app.getHttpServer())
      .put('/api/v1/users/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ password: 'newpass123', currentPassword: password, email: 'hijack@example.com' })
      .expect(200);
    // e-mail changes are ignored
    expect(ok.body.email).not.toBe('hijack@example.com');
    // the old refresh token (other sessions) is revoked …
    await request(app.getHttpServer()).post('/api/v1/auth/refresh').set('Cookie', [user.cookie]).expect(204);
    // … while the current session received a fresh one
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [refreshCookie(ok)])
      .expect(201);
  });

  describe('ownership of references', () => {
    it('rejects references to resources of other users', async () => {
      const alice = await createUser(`alice+${Date.now()}@example.com`);
      const bob = await createUser(`bob+${Date.now()}@example.com`);
      const aliceApiary = await createApiary(alice.token);
      const aliceHive = await createHive(alice.token);
      const bobHive = await createHive(bob.token);
      const auth = { Authorization: `Bearer ${bob.token}` };

      // hive in Alice's apiary
      await request(app.getHttpServer())
        .post('/api/v1/hives')
        .set(auth)
        .send({ hiveNumber: 'X', apiaryId: aliceApiary })
        .expect(400);
      // move own hive into Alice's apiary
      await request(app.getHttpServer())
        .put(`/api/v1/hives/${bobHive}`)
        .set(auth)
        .send({ apiaryId: aliceApiary })
        .expect(400);
      // inspection on Alice's hive
      await request(app.getHttpServer())
        .post('/api/v1/inspections')
        .set(auth)
        .send({ hiveId: aliceHive, date: '2026-05-01' })
        .expect(400);
      // Bestandsbuch entry for Alice's hive
      await request(app.getHttpServer())
        .post('/api/v1/bestandsbuch')
        .set(auth)
        .send({ hiveId: aliceHive, applicationDate: '2026-05-01' })
        .expect(400);
      // assign own queen to Alice's hive
      const queen = await request(app.getHttpServer()).post('/api/v1/queens').set(auth).send({}).expect(201);
      await request(app.getHttpServer())
        .post(`/api/v1/queens/${queen.body.id}/assign`)
        .set(auth)
        .send({ hiveId: aliceHive })
        .expect(400);

      // own references still work
      await request(app.getHttpServer())
        .post('/api/v1/inspections')
        .set(auth)
        .send({ hiveId: bobHive, date: '2026-05-01' })
        .expect(201);
    });
  });

  describe('Bestandsbuch', () => {
    it('assigns distinct running numbers to concurrent entries', async () => {
      const user = await createUser(`seq+${Date.now()}@example.com`);
      const results = await Promise.all(
        Array.from({ length: 8 }, () =>
          request(app.getHttpServer())
            .post('/api/v1/bestandsbuch')
            .set('Authorization', `Bearer ${user.token}`)
            .send({ applicationDate: '2026-06-01', medicineName: 'Oxalsäure' }),
        ),
      );
      const numbers = results.map((r) => r.body.sequenceNo).sort((a, b) => a - b);
      expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('soft-deletes entries, keeps their number and records revisions', async () => {
      const user = await createUser(`audit+${Date.now()}@example.com`);
      const auth = { Authorization: `Bearer ${user.token}` };
      const first = await request(app.getHttpServer())
        .post('/api/v1/bestandsbuch')
        .set(auth)
        .send({ applicationDate: '2026-07-01', medicineName: 'A', amount: '10 ml' })
        .expect(201);

      const updated = await request(app.getHttpServer())
        .put(`/api/v1/bestandsbuch/${first.body.id}`)
        .set(auth)
        .send({ amount: '20 ml' })
        .expect(200);
      expect(updated.body.revisions).toHaveLength(1);
      expect(updated.body.revisions[0].changes.amount).toEqual({ from: '10 ml', to: '20 ml' });

      await request(app.getHttpServer()).delete(`/api/v1/bestandsbuch/${first.body.id}`).set(auth).expect(200);

      const visible = await request(app.getHttpServer()).get('/api/v1/bestandsbuch').set(auth).expect(200);
      expect(visible.body).toHaveLength(0);
      const all = await request(app.getHttpServer())
        .get('/api/v1/bestandsbuch?includeDeleted=true')
        .set(auth)
        .expect(200);
      expect(all.body).toHaveLength(1);
      expect(all.body[0].deletedAt).toBeTruthy();

      // the deleted entry's number is not reused
      const next = await request(app.getHttpServer())
        .post('/api/v1/bestandsbuch')
        .set(auth)
        .send({ applicationDate: '2026-07-02', medicineName: 'B' })
        .expect(201);
      expect(next.body.sequenceNo).toBe(first.body.sequenceNo + 1);

      // deleted entries cannot be edited
      await request(app.getHttpServer())
        .put(`/api/v1/bestandsbuch/${first.body.id}`)
        .set(auth)
        .send({ amount: '30 ml' })
        .expect(404);
    });
  });

  it('admin user deletion removes Bestandsbuch data of that user', async () => {
    const admin = await createUser(`deladmin+${Date.now()}@example.com`, 'admin');
    const victim = await createUser(`delvictim+${Date.now()}@example.com`);
    await request(app.getHttpServer())
      .post('/api/v1/bestandsbuch')
      .set('Authorization', `Bearer ${victim.token}`)
      .send({ applicationDate: '2026-08-01', medicineName: 'C' })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/v1/admin/users/${victim.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .expect(200);

    const bb = app.get<Model<any>>(getModelToken('BestandsbuchEntry'));
    const counters = app.get<Model<any>>(getModelToken('BestandsbuchCounter'));
    expect(await bb.countDocuments({ userId: victim.id })).toBe(0);
    expect(await counters.countDocuments({ _id: { $regex: `^${victim.id}:` } })).toBe(0);
  });

  it('archiving a hive moves its queen to spare', async () => {
    const user = await createUser(`archive+${Date.now()}@example.com`);
    const auth = { Authorization: `Bearer ${user.token}` };
    const hiveId = await createHive(user.token);
    const queen = await request(app.getHttpServer()).post('/api/v1/queens').set(auth).send({}).expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/queens/${queen.body.id}/assign`)
      .set(auth)
      .send({ hiveId })
      .expect(201);

    await request(app.getHttpServer()).delete(`/api/v1/hives/${hiveId}`).set(auth).expect(200);

    const after = await request(app.getHttpServer()).get(`/api/v1/queens/${queen.body.id}`).set(auth).expect(200);
    expect(after.body.status).toBe('spare');
    expect(after.body.hiveHistory.every((h: any) => h.to)).toBe(true);
  });
});
