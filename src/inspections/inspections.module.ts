import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InspectionsService } from './inspections.service';
import { InspectionsController } from './inspections.controller';
import { Inspection, InspectionSchema } from './schemas/inspection.schema';
import { AuthModule } from '../auth/auth.module';
import { JwtGuard } from '../common/jwt.guard';
import { BestandsbuchModule } from '../bestandsbuch/bestandsbuch.module';
import { Hive, HiveSchema } from '../hives/schemas/hive.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Inspection.name, schema: InspectionSchema },
      { name: Hive.name, schema: HiveSchema },
    ]),
    AuthModule,
    BestandsbuchModule,
  ],
  controllers: [InspectionsController],
  providers: [InspectionsService, JwtGuard],
})
export class InspectionsModule {}
