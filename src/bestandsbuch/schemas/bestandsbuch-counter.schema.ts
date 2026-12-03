import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type BestandsbuchCounterDocument = BestandsbuchCounter & Document<string>;

/**
 * Atomic counter for the running number (laufende Nummer) of Bestandsbuch
 * entries. One document per user and year, `_id` = `${userId}:${year}`.
 */
@Schema({ collection: 'bestandsbuchcounters', versionKey: false })
export class BestandsbuchCounter {
  @Prop({ type: String, required: true })
  _id!: string;

  @Prop({ required: true, default: 0 })
  seq!: number;
}

export const BestandsbuchCounterSchema = SchemaFactory.createForClass(BestandsbuchCounter);
