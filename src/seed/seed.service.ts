import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const existed = await this.userModel.exists({ role: 'BCH' });
    if (existed) return;

    const username = (
      this.config.get<string>('SEED_ADMIN_USERNAME') || 'admin'
    )
      .trim()
      .toLowerCase();
    const password = this.config.get<string>('SEED_ADMIN_PASSWORD') || '123456';
    const name = this.config.get<string>('SEED_ADMIN_NAME') || 'Ban Chỉ Huy';

    await this.userModel.create({
      name,
      username,
      password: await bcrypt.hash(password, 10),
      role: 'BCH',
      phone: '',
      khuVuc: 'Toàn đơn vị',
      ghiChu: 'Tài khoản Ban Chỉ Huy mặc định',
      active: true,
    });

    this.logger.log(`Đã tạo tài khoản BCH: ${username}`);
  }
}
