import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateDanQuanDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập họ tên' })
  name: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9._]{3,32}$/, {
    message: 'Tên đăng nhập 3-32 ký tự, chỉ gồm chữ, số, dấu chấm hoặc gạch dưới',
  })
  username: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  khuVuc?: string;

  @IsOptional()
  @IsString()
  ghiChu?: string;
}

export class UpdateDanQuanDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  khuVuc?: string;

  @IsOptional()
  @IsString()
  ghiChu?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}
