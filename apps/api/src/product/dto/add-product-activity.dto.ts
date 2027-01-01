import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AddProductActivityDto {
  @IsString()
  @MaxLength(80)
  action: string;

  @IsString()
  @IsIn([
    'add_page',
    'batch_upload',
    'website_import',
    'whatsapp_import',
    'single_form',
  ])
  surface: string;

  @IsOptional()
  @IsString()
  @IsIn(['info', 'warn', 'error'])
  level?: 'info' | 'warn' | 'error';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  errorCode?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(599)
  httpStatus?: number;

  @IsOptional()
  @IsBoolean()
  online?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
