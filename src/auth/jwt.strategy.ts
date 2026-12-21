import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectModel } from '@nestjs/mongoose';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET', 'dqlt-dev-secret'),
    });
  }

  async validate(payload: { _id?: string }) {
    if (!payload?._id) {
      throw new UnauthorizedException('Phiên đăng nhập không còn hợp lệ');
    }

    const user = await this.userModel
      .findById(payload._id)
      .select('name username role active lockedUntil');

    if (!user) {
      throw new UnauthorizedException('Phiên đăng nhập không còn hợp lệ');
    }

    if (!user.active) {
      throw new UnauthorizedException(
        'Tài khoản đã bị khóa. Liên hệ Ban Chỉ Huy để mở khóa.',
      );
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      throw new UnauthorizedException(
        'Tài khoản đang tạm khóa do đăng nhập sai nhiều lần',
      );
    }

    return {
      _id: user._id.toString(),
      username: user.username,
      name: user.name,
      role: user.role,
    };
  }
}
