import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthUser } from '../common/auth-user';
import { Household, HouseholdDocument } from '../households/schemas/household.schema';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class StatsService {
  constructor(
    @InjectModel(Household.name)
    private readonly householdModel: Model<HouseholdDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async overview(user: AuthUser): Promise<any> {
    const match =
      user.role === 'BCH'
        ? {}
        : { managedBy: new Types.ObjectId(user._id) };

    const [summary] = await this.householdModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          hoDan: { $sum: 1 },
          thanhVien: { $sum: { $size: { $ifNull: ['$members', []] } } },
        },
      },
    ]);

    const hoDan = summary?.hoDan || 0;
    const thanhVien = summary?.thanhVien || 0;

    const recent = await this.householdModel
      .find(match)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('managedBy', 'name username khuVuc')
      .lean();

    if (user.role !== 'BCH') {
      return {
        role: user.role,
        hoDan,
        thanhVien,
        nhanKhau: hoDan + thanhVien,
        recent,
      };
    }

    const grouped = await this.householdModel.aggregate([
      {
        $group: {
          _id: '$managedBy',
          householdCount: { $sum: 1 },
          memberCount: { $sum: { $size: { $ifNull: ['$members', []] } } },
        },
      },
    ]);
    const map = new Map(grouped.map((row) => [String(row._id), row]));
    const militia = await this.userModel
      .find({ role: 'DAN_QUAN' })
      .select('name username phone khuVuc active')
      .sort({ name: 1 })
      .lean();

    return {
      role: user.role,
      hoDan,
      thanhVien,
      nhanKhau: hoDan + thanhVien,
      danQuanCount: militia.length,
      recent,
      danQuan: militia.map((item) => {
        const row = map.get(String(item._id));
        return {
          ...item,
          householdCount: row?.householdCount || 0,
          memberCount: row?.memberCount || 0,
        };
      }),
    };
  }
}
