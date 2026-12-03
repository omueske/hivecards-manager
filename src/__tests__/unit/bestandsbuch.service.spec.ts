import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BestandsbuchService } from '../../bestandsbuch/bestandsbuch.service';

describe('BestandsbuchService (unit)', () => {
  let service: BestandsbuchService;
  let model: any;
  let hiveModel: any;
  let apiaryModel: any;
  let userModel: any;
  let inspectionModel: any;
  let counterModel: any;

  beforeEach(async () => {
    model = {
      find: jest.fn(),
      distinct: jest.fn(),
      create: jest.fn(),
      findOne: jest.fn(),
      findOneAndUpdate: jest.fn(),
      deleteOne: jest.fn(),
      deleteMany: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ deletedCount: 1 }) }),
      updateOne: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ acknowledged: true }) }),
    };

    counterModel = {
      updateOne: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ acknowledged: true }) }),
      findOneAndUpdate: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: 'u1:2026', seq: 1 }) }),
      }),
    };

    hiveModel = {
      exists: jest.fn().mockResolvedValue({ _id: '507f1f77bcf86cd799439011' }),
      findOne: jest.fn().mockReturnValue({
        lean: () => ({
          exec: jest
            .fn()
            .mockResolvedValue({ _id: '507f1f77bcf86cd799439011', hiveNumber: 'V-01', apiaryId: 'a1' }),
        }),
      }),
    };

    apiaryModel = {
      findOne: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: 'a1', name: 'Heimstand' }) }),
      }),
    };

    userModel = {
      findById: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: 'u1', username: 'Oliver Imker' }) }),
      }),
    };

    inspectionModel = {
      findOneAndUpdate: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(null) }),
      findOne: jest.fn().mockReturnValue({ lean: () => ({ exec: jest.fn().mockResolvedValue(null) }) }),
      create: jest.fn().mockResolvedValue({ _id: 'i1' }),
      deleteOne: jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue({ deletedCount: 1 }) }),
    };

    model.findOne.mockReturnValue({ sort: () => ({ lean: () => ({ exec: jest.fn().mockResolvedValue(null) }) }) });
    model.create.mockImplementation(async (payload: any) => ({ _id: 'b1', toObject: () => payload }));

    const module = await Test.createTestingModule({
      providers: [
        BestandsbuchService,
        { provide: getModelToken('BestandsbuchEntry'), useValue: model },
        { provide: getModelToken('Hive'), useValue: hiveModel },
        { provide: getModelToken('Apiary'), useValue: apiaryModel },
        { provide: getModelToken('User'), useValue: userModel },
        { provide: getModelToken('Inspection'), useValue: inspectionModel },
        { provide: getModelToken('BestandsbuchCounter'), useValue: counterModel },
      ],
    }).compile();

    service = module.get(BestandsbuchService);
  });

  it('fills hive/apiary/user fields on create', async () => {
    const result = await service.create(
      {
        hiveId: '507f1f77bcf86cd799439011',
        applicationDate: '2026-03-03',
        medicineName: 'Oxalsäure',
      },
      'u1',
      { skipInspectionSync: true },
    );

    expect(result.hiveLabel).toBe('Heimstand - V-01');
    expect(result.apiaryName).toBe('Heimstand');
    expect(result.beekeeperName).toBe('Oliver Imker');
    expect(result.treatedBy).toBe('Oliver Imker');
  });

  it('creates entry when syncing from treatment inspection', async () => {
    model.findOne.mockReturnValueOnce({ lean: () => ({ exec: jest.fn().mockResolvedValue(null) }) });

    await service.syncFromInspection(
      {
        id: 'i55',
        type: 'treatment',
        hiveId: '507f1f77bcf86cd799439011',
        date: '2026-03-01',
        treatmentAgent: 'Ameisensäure 60%',
        treatmentAmount: '150 ml',
      },
      'u1',
    );

    expect(model.create).toHaveBeenCalled();
  });

  it('creates treatment inspection when bestandsbuch entry has none', async () => {
    model.create.mockImplementationOnce(async (payload: any) => ({ _id: 'b9', toObject: () => payload }));

    await service.create(
      {
        hiveId: '507f1f77bcf86cd799439011',
        applicationDate: '2026-03-02',
        medicineName: 'Oxuvar',
        amount: '30 ml',
      },
      'u1',
    );

    expect(inspectionModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'treatment',
        treatmentAgent: 'Oxuvar',
        treatmentAmount: '30 ml',
      }),
    );
  });

  it('takes the running number from the atomic counter', async () => {
    counterModel.findOneAndUpdate.mockReturnValueOnce({
      lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: 'u1:2026', seq: 7 }) }),
    });
    const result = await service.create({ applicationDate: '2026-04-01', medicineName: 'X' }, 'u1', {
      skipInspectionSync: true,
    });
    expect(result.sequenceNo).toBe(7);
    expect(counterModel.updateOne).toHaveBeenCalledWith(
      { _id: 'u1:2026' },
      { $max: { seq: 0 } },
      { upsert: true },
    );
  });

  it('rejects hives of other users', async () => {
    hiveModel.exists.mockResolvedValueOnce(null);
    await expect(
      service.create({ hiveId: '507f1f77bcf86cd799439099', applicationDate: '2026-04-01' }, 'u1'),
    ).rejects.toThrow('hiveId');
  });

  it('soft-deletes entries instead of removing them', async () => {
    model.findOne.mockReturnValueOnce({
      lean: () => ({ exec: jest.fn().mockResolvedValue({ _id: 'b1', userId: 'u1' }) }),
    });
    await service.remove('b1', 'u1');
    expect(model.deleteOne).not.toHaveBeenCalled();
    expect(model.updateOne).toHaveBeenCalledWith(
      { _id: 'b1', userId: 'u1' },
      { $set: { deletedAt: expect.any(Date), deletedReason: 'manual' } },
    );
  });

  it('records a revision with changed fields on update', async () => {
    const existing = { _id: 'b1', userId: 'u1', applicationDate: '2026-03-01', year: 2026, sequenceNo: 3, amount: '10 ml', revisions: [] };
    model.findOne.mockReturnValueOnce({ lean: () => ({ exec: jest.fn().mockResolvedValue(existing) }) });
    model.findOneAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({ ...existing, amount: '20 ml' }) });

    await service.update('b1', { amount: '20 ml' }, 'u1', { skipInspectionSync: true });

    const [, update] = model.findOneAndUpdate.mock.calls[0];
    expect(update.$set).not.toHaveProperty('revisions');
    expect(update.$set).not.toHaveProperty('_id');
    expect(update.$push.revisions).toEqual(
      expect.objectContaining({
        source: 'inspection-sync',
        changes: expect.objectContaining({ amount: { from: '10 ml', to: '20 ml' } }),
      }),
    );
  });
});
