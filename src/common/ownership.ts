import { BadRequestException } from '@nestjs/common';
import { Model } from 'mongoose';

/** 24 hex chars – stricter than mongoose.isValidObjectId, which accepts any 12-char string. */
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

/**
 * Ensures that a referenced document (e.g. the hive of an inspection) exists
 * and belongs to the given user. Prevents linking data to other users'
 * resources by passing foreign ids in a request body.
 *
 * Throws 400 because the problem is an invalid reference in the request.
 */
export async function assertOwnedReference(
  model: Model<any>,
  id: unknown,
  userId: string,
  field: string,
): Promise<void> {
  if (typeof id !== 'string' || !OBJECT_ID.test(id)) {
    throw new BadRequestException(`${field} is invalid`);
  }
  const exists = await model.exists({ _id: id, userId });
  if (!exists) {
    throw new BadRequestException(`${field} does not reference an existing resource`);
  }
}
