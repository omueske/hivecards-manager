import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type BestandsbuchEntryDocument = BestandsbuchEntry & Document;

@Schema({ timestamps: true })
export class BestandsbuchEntry {
  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ index: true })
  inspectionId?: string;

  @Prop({ index: true })
  hiveId?: string;

  @Prop({ index: true })
  year?: number;

  @Prop()
  beekeeperName?: string;

  @Prop()
  streetHouseNumber?: string;

  @Prop()
  postalCode?: string;

  @Prop()
  city?: string;

  @Prop()
  phone?: string;

  @Prop()
  apiaryName?: string;

  @Prop()
  operationNumber?: string;

  @Prop({ default: 1 })
  sheetNumber?: number;

  @Prop({ index: true })
  sequenceNo?: number;

  @Prop({ index: true })
  applicationDate?: string;

  @Prop()
  hiveLabel?: string;

  @Prop()
  medicineName?: string;

  @Prop()
  supplierNameAddress?: string;

  @Prop()
  administrationType?: string;

  @Prop()
  amount?: string;

  @Prop()
  withdrawalPeriod?: string;

  @Prop()
  treatedBy?: string;

  @Prop()
  prescribingVet?: string;

  @Prop()
  purchaseReceipt?: string;

  @Prop()
  treatmentDuration?: string;

  @Prop()
  notes?: string;

  @Prop({ enum: ['manual', 'inspection-sync'], default: 'manual' })
  source!: 'manual' | 'inspection-sync';

  /**
   * Soft delete: entries of the Bestandsbuch are a legal record and must stay
   * traceable. Deleted entries keep their running number and are hidden by default.
   */
  @Prop({ type: Date, default: null, index: true })
  deletedAt?: Date | null;

  @Prop()
  deletedReason?: string;

  /** Change history: previous and new value of every changed field. */
  @Prop({
    type: [
      {
        _id: false,
        changedAt: { type: Date, required: true },
        source: { type: String },
        changes: { type: MongooseSchema.Types.Mixed },
      },
    ],
    default: [],
  })
  revisions?: Array<{ changedAt: Date; source?: string; changes: Record<string, { from: unknown; to: unknown }> }>;

  createdAt?: Date;
  updatedAt?: Date;
}

export const BestandsbuchEntrySchema = SchemaFactory.createForClass(BestandsbuchEntry);
BestandsbuchEntrySchema.index({ userId: 1, year: 1, sequenceNo: 1 }, { unique: false });
BestandsbuchEntrySchema.index({ userId: 1, inspectionId: 1 }, { unique: false, sparse: true });
