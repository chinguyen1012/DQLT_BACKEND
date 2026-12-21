import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class MemberDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập họ tên thành viên' })
  hoTen: string;

  @Type(() => Number)
  @IsInt({ message: 'Tuổi thành viên phải là số nguyên' })
  @Min(0, { message: 'Tuổi không hợp lệ' })
  @Max(130, { message: 'Tuổi không hợp lệ' })
  tuoi: number;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn quan hệ' })
  quanHe: string;

  @IsOptional()
  @IsString()
  soDienThoai?: string;
}

export class CreateHouseholdDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên chủ hộ' })
  hoTen: string;

  @Type(() => Number)
  @IsInt({ message: 'Tuổi phải là số nguyên' })
  @Min(0)
  @Max(130)
  tuoi: number;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ' })
  diaChi: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập số điện thoại' })
  soDienThoai: string;

  @IsOptional()
  @IsString()
  ghiChu?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number;

  @IsOptional()
  @IsMongoId({ message: 'Dân quân phụ trách không hợp lệ' })
  managedBy?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MemberDto)
  members?: MemberDto[];
}

export class UpdateHouseholdDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Tên chủ hộ không được để trống' })
  hoTen?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tuổi phải là số nguyên' })
  @Min(0)
  @Max(130)
  tuoi?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Địa chỉ không được để trống' })
  diaChi?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Số điện thoại không được để trống' })
  soDienThoai?: string;

  @IsOptional()
  @IsString()
  ghiChu?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng?: number | null;

  @IsOptional()
  @IsMongoId({ message: 'Dân quân phụ trách không hợp lệ' })
  managedBy?: string;
}
