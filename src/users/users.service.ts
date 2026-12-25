import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
import { AuthUser } from '../common/auth-user';
import { assertObjectId, escapeRegex } from '../common/object-id';
import { Household, HouseholdDocument } from '../households/schemas/household.schema';
import {
  CreateDanQuanDto,
  ResetPasswordDto,
  UpdateDanQuanDto,
  UpdateProfileDto,
} from './dto/user.dto';
import { User, UserDocument } from './schemas/user.schema';

const PUBLIC_FIELDS = 'name username phone role khuVuc ghiChu active createdAt';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Household.name)
    private readonly householdModel: Model<HouseholdDocument>,
  ) {}

  async getMe(id: string) {
    return this.findOne({ _id: id, role: 'BCH' } as AuthUser, id);
  }

  async updateMe(id: string, dto: UpdateProfileDto) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    await user.save();
    return this.present(user);
  }

  async changePassword(id: string, oldPassword: string, newPassword: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    const matched = await bcrypt.compare(oldPassword, user.password);
    if (!matched) throw new BadRequestException('Mật khẩu hiện tại không đúng');
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    return { ok: true };
  }

  async findAll(query?: { q?: string; page?: number; limit?: number }): Promise<any> {
    const filter: Record<string, unknown> = { role: 'DAN_QUAN' };
    const keyword = query?.q?.trim();
    if (keyword) {
      const regex = new RegExp(escapeRegex(keyword), 'i');
      filter.$or = [
        { name: regex },
        { username: regex },
        { phone: regex },
        { khuVuc: regex },
      ];
    }

    const paginate = query?.page != null || query?.limit != null;
    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));

    const finder = this.userModel
      .find(filter)
      .select(PUBLIC_FIELDS)
      .sort({ createdAt: -1 });

    const [users, total] = await Promise.all([
      (paginate ? finder.skip((page - 1) * limit).limit(limit) : finder).lean(),
      paginate ? this.userModel.countDocuments(filter) : Promise.resolve(0),
    ]);

    const counts = await this.householdModel.aggregate([
      {
        $match: {
          managedBy: { $in: users.map((user) => user._id) },
        },
      },
      {
        $group: {
          _id: '$managedBy',
          householdCount: { $sum: 1 },
          memberCount: { $sum: { $size: { $ifNull: ['$members', []] } } },
        },
      },
    ]);
    const map = new Map(counts.map((row) => [String(row._id), row]));
    const items = users.map((user) => {
      const row = map.get(String(user._id));
      return {
        ...user,
        householdCount: row?.householdCount || 0,
        memberCount: row?.memberCount || 0,
      };
    });

    if (!paginate) return items;
    return { items, total, page, limit };
  }

  async findOne(actor: AuthUser, id: string) {
    assertObjectId(id, 'Tài khoản');
    if (actor.role !== 'BCH' && actor._id !== id) {
      throw new ForbiddenException('Bạn không có quyền xem tài khoản này');
    }

    const user = await this.userModel.findById(id).select(PUBLIC_FIELDS);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    const [row] = await this.householdModel.aggregate([
      { $match: { managedBy: new Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          householdCount: { $sum: 1 },
          memberCount: { $sum: { $size: { $ifNull: ['$members', []] } } },
        },
      },
    ]);

    return {
      ...user.toObject(),
      householdCount: row?.householdCount || 0,
      memberCount: row?.memberCount || 0,
    };
  }

  async create(dto: CreateDanQuanDto) {
    const username = dto.username.trim().toLowerCase();
    const existed = await this.userModel.exists({ username });
    if (existed) {
      throw new BadRequestException('Tên đăng nhập đã tồn tại');
    }

    const user = await this.userModel.create({
      name: dto.name.trim(),
      username,
      password: await bcrypt.hash(dto.password, 10),
      phone: dto.phone?.trim() || '',
      khuVuc: dto.khuVuc?.trim() || '',
      ghiChu: dto.ghiChu?.trim() || '',
      role: 'DAN_QUAN',
      active: true,
    });

    return {
      ...(await this.present(user)),
      householdCount: 0,
      memberCount: 0,
    };
  }

  async update(id: string, dto: UpdateDanQuanDto) {
    assertObjectId(id, 'Tài khoản');
    const user = await this.userModel.findOne({ _id: id, role: 'DAN_QUAN' });
    if (!user) throw new NotFoundException('Không tìm thấy dân quân');

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.khuVuc !== undefined) user.khuVuc = dto.khuVuc.trim();
    if (dto.ghiChu !== undefined) user.ghiChu = dto.ghiChu.trim();
    if (dto.active !== undefined) {
      user.active = dto.active;
      if (dto.active) {
        user.lockedUntil = null;
        user.loginFailedCount = 0;
      }
    }

    await user.save();
    return this.findOne({ _id: id, role: 'BCH' } as AuthUser, id);
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    assertObjectId(id, 'Tài khoản');
    const user = await this.userModel.findOne({ _id: id, role: 'DAN_QUAN' });
    if (!user) throw new NotFoundException('Không tìm thấy dân quân');
    user.password = await bcrypt.hash(dto.password, 10);
    user.loginFailedCount = 0;
    user.lockedUntil = null;
    await user.save();
    return { ok: true };
  }

  async remove(id: string) {
    assertObjectId(id, 'Tài khoản');
    const user = await this.userModel.findOne({ _id: id, role: 'DAN_QUAN' });
    if (!user) throw new NotFoundException('Không tìm thấy dân quân');

    const householdCount = await this.householdModel.countDocuments({
      managedBy: user._id,
    });
    if (householdCount > 0) {
      throw new BadRequestException(
        `Tài khoản đang phụ trách ${householdCount} hộ dân. Hãy chuyển hoặc xóa các hộ trước khi xóa tài khoản.`,
      );
    }

    await user.deleteOne();
    return { ok: true };
  }

  private present(user: UserDocument) {
    return {
      _id: user._id.toString(),
      name: user.name,
      username: user.username,
      phone: user.phone || '',
      role: user.role,
      khuVuc: user.khuVuc || '',
      ghiChu: user.ghiChu || '',
      active: user.active,
      createdAt: (user as any).createdAt,
    };
  }
}
