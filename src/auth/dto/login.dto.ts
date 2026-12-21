import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString({ message: 'Vui lòng nhập tài khoản' })
  username: string;

  @IsString()
  @MinLength(1, { message: 'Vui lòng nhập mật khẩu' })
  password: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
