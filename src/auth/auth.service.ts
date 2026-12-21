import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly jwtService: JwtService,
  ) {}

  async login(username: string, password: string, rememberMe = false) {
    const normalized = username.trim().toLowerCase();
    const user = await this.userModel.findOne({ username: normalized });

    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại');
    }

    if (!user.active) {
      throw new UnauthorizedException(
        'Tài khoản đã bị khóa. Liên hệ Ban Chỉ Huy để mở khóa.',
      );
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      const remainMin = Math.max(
        1,
        Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60000),
      );
      throw new UnauthorizedException(
        `Tài khoản tạm khóa do đăng nhập sai nhiều lần. Thử lại sau ${remainMin} phút.`,
      );
    }

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) {
      const fails = (user.loginFailedCount || 0) + 1;
      user.loginFailedCount = fails;
      if (fails >= MAX_FAILS) {
        user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        user.loginFailedCount = 0;
      }
      await user.save();
      throw new UnauthorizedException(
        fails >= MAX_FAILS
          ? `Sai mật khẩu. Tài khoản tạm khóa ${LOCK_MINUTES} phút.`
          : 'Sai mật khẩu',
      );
    }

    if (user.loginFailedCount || user.lockedUntil) {
      user.loginFailedCount = 0;
      user.lockedUntil = null;
      await user.save();
    }

    const payload = {
      _id: user._id.toString(),
      username: user.username,
      name: user.name,
      role: user.role,
    };

    const expiresIn = rememberMe ? '30d' : '7d';

    return {
      access_token: this.jwtService.sign(payload, {
        expiresIn: expiresIn as `${number}d`,
      }),
      expiresIn,
      user: {
        _id: user._id.toString(),
        name: user.name,
        username: user.username,
        phone: user.phone || '',
        role: user.role,
        khuVuc: user.khuVuc || '',
        ghiChu: user.ghiChu || '',
        active: user.active,
      },
    };
  }
}
