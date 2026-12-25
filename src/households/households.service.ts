import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthUser } from '../common/auth-user';
import { assertObjectId, escapeRegex } from '../common/object-id';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  CreateHouseholdDto,
  MemberDto,
  UpdateHouseholdDto,
} from './dto/household.dto';
import { Household, HouseholdDocument } from './schemas/household.schema';
import { normalizeKhuPho } from './khu-pho';

const MANAGER_FIELDS = 'name username phone khuVuc';

@Injectable()
export class HouseholdsService {
  constructor(
    @InjectModel(Household.name)
    private readonly householdModel: Model<HouseholdDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async list(
    user: AuthUser,
    query: { q?: string; managedBy?: string; khuPho?: string; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const filter: Record<string, unknown> = {};

    if (user.role === 'DAN_QUAN') {
      filter.managedBy = new Types.ObjectId(user._id);
    } else if (query.managedBy) {
      assertObjectId(query.managedBy, 'Dân quân');
      filter.managedBy = new Types.ObjectId(query.managedBy);
    }

    const keyword = query.q?.trim();
    if (keyword) {
      const regex = new RegExp(escapeRegex(keyword), 'i');
      filter.$or = [
        { hoTen: regex },
        { diaChi: regex },
        { khuPho: regex },
        { soDienThoai: regex },
        { 'members.hoTen': regex },
        { 'members.soDienThoai': regex },
      ];
    }

    const khuPho = normalizeKhuPho(query.khuPho);
    if (khuPho) {
      filter.khuPho = {
        $regex: new RegExp(`^(?:khu phố\\s+)?${escapeRegex(khuPho)}$`, 'i'),
      };
    }

    const [items, total] = await Promise.all([
      this.householdModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('managedBy', MANAGER_FIELDS)
        .lean(),
      this.householdModel.countDocuments(filter),
    ]);

    return { items: items.map((item) => this.present(item)), total, page, limit };
  }

  async findOne(user: AuthUser, id: string) {
    const doc = await this.loadOwned(user, id);
    await doc.populate('managedBy', MANAGER_FIELDS);
    return this.present(doc.toObject());
  }

  async create(user: AuthUser, dto: CreateHouseholdDto) {
    const managedBy = await this.resolveManager(user, dto.managedBy, true);
    const household = await this.householdModel.create({
      hoTen: dto.hoTen.trim(),
      namSinh: dto.namSinh,
      khuPho: dto.khuPho.trim(),
      diaChi: dto.diaChi.trim(),
      soDienThoai: dto.soDienThoai.trim(),
      ghiChu: dto.ghiChu?.trim() || '',
      lat: dto.lat,
      lng: dto.lng,
      managedBy,
      members: (dto.members || []).map((member) => this.cleanMember(member)),
    });
    return this.findOne(user, household._id.toString());
  }

  async update(user: AuthUser, id: string, dto: UpdateHouseholdDto) {
    const doc = await this.loadOwned(user, id);

    if (dto.hoTen !== undefined) doc.hoTen = dto.hoTen.trim();
    if (dto.namSinh !== undefined) doc.namSinh = dto.namSinh;
    if (dto.khuPho !== undefined) doc.khuPho = dto.khuPho.trim();
    if (dto.diaChi !== undefined) doc.diaChi = dto.diaChi.trim();
    if (dto.soDienThoai !== undefined) doc.soDienThoai = dto.soDienThoai.trim();
    if (dto.ghiChu !== undefined) doc.ghiChu = dto.ghiChu.trim();
    if (dto.lat !== undefined) doc.lat = dto.lat ?? undefined;
    if (dto.lng !== undefined) doc.lng = dto.lng ?? undefined;
    if (
      dto.diaChi !== undefined &&
      dto.lat === undefined &&
      dto.lng === undefined
    ) {
      doc.lat = undefined;
      doc.lng = undefined;
    }

    if (dto.managedBy !== undefined) {
      if (user.role !== 'BCH') {
        throw new ForbiddenException('Chỉ Ban Chỉ Huy được chuyển hộ sang dân quân khác');
      }
      doc.managedBy = await this.resolveManager(user, dto.managedBy, false);
    }

    await doc.save();
    return this.findOne(user, id);
  }

  async remove(user: AuthUser, id: string) {
    const doc = await this.loadOwned(user, id);
    await doc.deleteOne();
    return { ok: true };
  }

  async addMember(user: AuthUser, id: string, dto: MemberDto) {
    const doc = await this.loadOwned(user, id);
    doc.members.push(this.cleanMember(dto) as any);
    await doc.save();
    return this.findOne(user, id);
  }

  async updateMember(
    user: AuthUser,
    id: string,
    memberId: string,
    dto: MemberDto,
  ) {
    const doc = await this.loadOwned(user, id);
    const member = this.memberList(doc).id(memberId);
    if (!member) throw new NotFoundException('Không tìm thấy thành viên');
    member.hoTen = dto.hoTen.trim();
    member.namSinh = dto.namSinh;
    member.quanHe = dto.quanHe.trim();
    member.soDienThoai = dto.soDienThoai?.trim() || '';
    await doc.save();
    return this.findOne(user, id);
  }

  async removeMember(user: AuthUser, id: string, memberId: string) {
    const doc = await this.loadOwned(user, id);
    const member = this.memberList(doc).id(memberId);
    if (!member) throw new NotFoundException('Không tìm thấy thành viên');
    member.deleteOne();
    await doc.save();
    return this.findOne(user, id);
  }

  private async loadOwned(user: AuthUser, id: string) {
    assertObjectId(id, 'Hộ dân');
    const doc = await this.householdModel.findById(id);
    if (!doc) throw new NotFoundException('Không tìm thấy hộ dân');
    if (user.role !== 'BCH' && String(doc.managedBy) !== user._id) {
      throw new ForbiddenException(
        'Bạn chỉ được quản lý hộ dân do mình phụ trách',
      );
    }
    return doc;
  }

  private async resolveManager(
    user: AuthUser,
    managedBy: string | undefined,
    creating: boolean,
  ) {
    if (user.role === 'DAN_QUAN') {
      return new Types.ObjectId(user._id);
    }

    if (!managedBy) {
      throw new BadRequestException('Chọn dân quân phụ trách hộ dân');
    }
    assertObjectId(managedBy, 'Dân quân');

    const manager = await this.userModel.findOne({
      _id: managedBy,
      role: 'DAN_QUAN',
      ...(creating ? { active: true } : {}),
    });
    if (!manager) {
      throw new BadRequestException(
        creating
          ? 'Dân quân phụ trách không hợp lệ hoặc đang bị khóa'
          : 'Dân quân phụ trách không hợp lệ',
      );
    }
    return manager._id;
  }

  private memberList(doc: HouseholdDocument) {
    return doc.members as unknown as {
      id(memberId: string): {
        hoTen: string;
        namSinh?: number;
        tuoi?: number;
        quanHe: string;
        soDienThoai: string;
        deleteOne(): void;
      } | null;
    };
  }

  private cleanMember(member: MemberDto) {
    return {
      hoTen: member.hoTen.trim(),
      namSinh: member.namSinh,
      quanHe: member.quanHe.trim(),
      soDienThoai: member.soDienThoai?.trim() || '',
    };
  }

  private present(doc: Record<string, any>) {
    const year = new Date().getFullYear();
    const birthYear = (namSinh?: number, tuoi?: number) => {
      if (typeof namSinh === 'number') return namSinh;
      if (typeof tuoi === 'number') return year - tuoi;
      return undefined;
    };

    return {
      ...doc,
      namSinh: birthYear(doc.namSinh, doc.tuoi),
      khuPho: doc.khuPho || '',
      members: (doc.members || []).map((member: Record<string, any>) => ({
        ...member,
        namSinh: birthYear(member.namSinh, member.tuoi),
      })),
    };
  }
}
