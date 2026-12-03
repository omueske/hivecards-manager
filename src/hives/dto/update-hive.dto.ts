import { OmitType, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, ValidateIf } from 'class-validator';
import { CreateHiveDto } from './create-hive.dto';

export class UpdateHiveDto extends PartialType(OmitType(CreateHiveDto, ['apiaryId'] as const)) {
  /** null or '' unlinks the hive from its apiary */
  @IsOptional()
  @ValidateIf((_o, v) => v !== '')
  @IsString()
  apiaryId?: string | null;
}
