import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersController } from './users.controller';
import { AdminController } from './admin.controller';
import { User, UserSchema } from './schemas/user.schema';
import { MailModule } from '../mail/mail.module';
import { Apiary, ApiarySchema } from '../apiaries/schemas/apiary.schema';
import { Hive, HiveSchema } from '../hives/schemas/hive.schema';
import { Queen, QueenSchema } from '../queens/schemas/queen.schema';
import { Inspection, InspectionSchema } from '../inspections/schemas/inspection.schema';
import {
  TreatmentAgent,
  TreatmentAgentSchema,
} from '../treatment-agents/schemas/treatment-agent.schema';
import {
  BestandsbuchEntry,
  BestandsbuchEntrySchema,
} from '../bestandsbuch/schemas/bestandsbuch-entry.schema';
import {
  BestandsbuchCounter,
  BestandsbuchCounterSchema,
} from '../bestandsbuch/schemas/bestandsbuch-counter.schema';
import {
  BreedingBookEntry,
  BreedingBookEntrySchema,
} from '../breeding-book/schemas/breeding-book-entry.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Apiary.name, schema: ApiarySchema },
      { name: Hive.name, schema: HiveSchema },
      { name: Queen.name, schema: QueenSchema },
      { name: Inspection.name, schema: InspectionSchema },
      { name: TreatmentAgent.name, schema: TreatmentAgentSchema },
      { name: BestandsbuchEntry.name, schema: BestandsbuchEntrySchema },
      { name: BestandsbuchCounter.name, schema: BestandsbuchCounterSchema },
      { name: BreedingBookEntry.name, schema: BreedingBookEntrySchema },
    ]),
    MailModule,
    // Rate limit for /auth endpoints (login, register, password reset, refresh).
    // Configurable via AUTH_RATE_LIMIT (requests per minute per IP, default 10).
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: Number(process.env.AUTH_RATE_LIMIT) || 10,
        skipIf: () => process.env.NODE_ENV === 'test',
      },
    ]),
  ],
  providers: [AuthService],
  controllers: [AuthController, UsersController, AdminController],
  exports: [AuthService],
})
export class AuthModule {}
