import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Hive, HiveDocument } from './schemas/hive.schema';
import { CreateHiveDto } from './dto/create-hive.dto';
import { UpdateHiveDto } from './dto/update-hive.dto';
import { Apiary, ApiaryDocument } from '../apiaries/schemas/apiary.schema';
import { assertOwnedReference } from '../common/ownership';
import { Queen, QueenDocument } from '../queens/schemas/queen.schema';

@Injectable()
export class HiveService {
  private readonly logger = new Logger(HiveService.name);
  constructor(
    @InjectModel(Hive.name) private hiveModel: Model<HiveDocument>,
    @InjectModel(Apiary.name) private apiaryModel: Model<ApiaryDocument>,
    @InjectModel(Queen.name) private queenModel: Model<QueenDocument>,
  ) {}

  async create(dto: CreateHiveDto, userId: string) {
    this.logger.log(`Creating hive in DB hiveNumber=${dto.hiveNumber}`);
    await assertOwnedReference(this.apiaryModel, dto.apiaryId, userId, 'apiaryId');
    const doc = new this.hiveModel({ ...dto, userId });
    await doc.save();
    this.logger.log(`Saved hive to DB id=${doc._id.toString()}`);
    return this.toResponse(doc);
  }

  async findAll(filter: any = {}, userId: string, page = 1, limit = 25) {
    const scope = { ...filter, userId };
    const skip = (page - 1) * limit;
    this.logger.debug(`DB findAll hives scope=${JSON.stringify(filter)} skip=${skip} limit=${limit}`);
    const [items, total] = await Promise.all([
      this.hiveModel.find(scope).skip(skip).limit(limit).lean().exec(),
      this.hiveModel.countDocuments(scope).exec(),
    ]);
    this.logger.debug(`DB findAll hives returned total=${total} items=${items.length} (page=${page})`);
    const mapped = (items as any[]).map((d) => ({ ...d, id: d._id }));
    return { pagination: { page, limit, total }, items: mapped } as any;
  }

  async findOne(id: string, userId: string) {
    this.logger.debug(`DB findOne hive id=${id}`);
    const doc = await this.hiveModel.findOne({ _id: id, userId }).lean().exec();
    if (!doc) {
      this.logger.warn(`Hive not found or not owned id=${id}`);
      throw new NotFoundException('Hive not found');
    }
    return { ...doc, id: (doc as any)._id } as any;
  }

  async update(id: string, dto: UpdateHiveDto, userId: string) {
    this.logger.debug(`DB update hive id=${id} fields=${Object.keys(dto).join(',')}`);
    const update: any = { ...dto };
    if ('apiaryId' in dto && (dto.apiaryId === null || dto.apiaryId === '')) {
      delete update.apiaryId;
      (update as any).$unset = { apiaryId: 1 };
    } else if (dto.apiaryId !== undefined) {
      await assertOwnedReference(this.apiaryModel, dto.apiaryId, userId, 'apiaryId');
    }
    const doc = await this.hiveModel
      .findOneAndUpdate({ _id: id, userId }, update, { returnDocument: 'after' })
      .lean()
      .exec();
    if (!doc) {
      this.logger.warn(`Update failed - hive not found or not owned id=${id}`);
      throw new NotFoundException('Hive not found');
    }
    if (dto.status === 'archived') {
      await this.releaseQueens(id, userId);
    }
    return { ...doc, id: (doc as any)._id } as any;
  }

  async remove(id: string, userId: string) {
    this.logger.debug(`DB archive hive id=${id}`);
    const doc = await this.hiveModel
      .findOneAndUpdate({ _id: id, userId }, { status: 'archived' }, { returnDocument: 'after' })
      .lean()
      .exec();
    if (!doc) {
      this.logger.warn(`Archive failed - hive not found or not owned id=${id}`);
      throw new NotFoundException('Hive not found');
    }
    await this.releaseQueens(id, userId);
    return;
  }

  /**
   * When a hive is archived its queen(s) leave the hive: the open assignment
   * is closed and the queen becomes a spare queen ("Reserve").
   */
  private async releaseQueens(hiveId: string, userId: string): Promise<void> {
    const now = new Date();
    const queens = await this.queenModel
      .find({ userId, 'hiveHistory.hiveId': hiveId, 'hiveHistory.to': null })
      .exec();
    for (const queen of queens) {
      let changed = false;
      for (const entry of queen.hiveHistory ?? []) {
        if (!entry.to && entry.hiveId === hiveId) {
          (entry as any).to = now;
          changed = true;
        }
      }
      if (!changed) continue;
      if (queen.status === 'active') queen.status = 'spare';
      queen.markModified('hiveHistory');
      await queen.save();
      this.logger.log(`Released queen id=${String(queen._id)} from archived hive id=${hiveId}`);
    }
  }

  private toResponse(doc: HiveDocument) {
    return { ...doc.toObject(), id: doc._id } as any;
  }
}
