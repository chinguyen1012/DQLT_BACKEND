import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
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
import { KHU_PHO } from '../khu-pho';

const CURRENT_YEAR = new Date().getFullYear();

export class MemberDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập họ tên thành viên' })
  hoTen: string;

  @Type(() => Number)
  @IsInt({ message: 'Năm sinh thành viên phải là số nguyên' })
  @Min(1900, { message: 'Năm sinh không hợp lệ' })
  @Max(CURRENT_YEAR, { message: 'Năm sinh không hợp lệ' })
  namSinh: number;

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
  @IsInt({ message: 'Năm sinh phải là số nguyên' })
  @Min(1900, { message: 'Năm sinh không hợp lệ' })
  @Max(CURRENT_YEAR, { message: 'Năm sinh không hợp lệ' })
  namSinh: number;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn khu phố' })
  @IsIn(KHU_PHO, { message: 'Vui lòng chọn khu phố trong danh sách' })
  khuPho: string;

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
  @IsInt({ message: 'Năm sinh phải là số nguyên' })
  @Min(1900, { message: 'Năm sinh không hợp lệ' })
  @Max(CURRENT_YEAR, { message: 'Năm sinh không hợp lệ' })
  namSinh?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Khu phố không được để trống' })
  @IsIn(KHU_PHO, { message: 'Vui lòng chọn khu phố trong danh sách' })
  khuPho?: string;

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
