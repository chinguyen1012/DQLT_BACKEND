import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthUser } from '../common/auth-user';
import { Household, HouseholdDocument } from '../households/schemas/household.schema';
import { User, UserDocument } from '../users/schemas/user.schema';

type HouseLean = {
  _id: Types.ObjectId;
  hoTen: string;
  namSinh?: number;
  tuoi?: number;
  khuPho?: string;
  diaChi: string;
  soDienThoai: string;
  ghiChu?: string;
  lat?: number;
  lng?: number;
  managedBy: Types.ObjectId;
  members?: { hoTen?: string; namSinh?: number; tuoi?: number; quanHe?: string; soDienThoai?: string }[];
  createdAt?: Date;
  updatedAt?: Date;
};

const MONTHS = ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12'];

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

    const houses = (await this.householdModel
      .find(match)
      .sort({ updatedAt: -1, createdAt: -1 })
      .populate('managedBy', 'name username khuVuc')
      .lean()) as unknown as HouseLean[];

    const year = new Date().getFullYear();
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    let thanhVien = 0;
    let withLocation = 0;
    let withNote = 0;
    let withKhuPho = 0;
    let withBirthYear = 0;
    let withPhone = 0;
    let newThisMonth = 0;
    let newLastMonth = 0;

    const khuPhoMap = new Map<string, { hoDan: number; nhanKhau: number }>();
    const relationMap = new Map<string, number>();
    const ageMap = new Map<string, number>([
      ['Dưới 18', 0],
      ['18–35', 0],
      ['36–59', 0],
      ['60 trở lên', 0],
      ['Chưa rõ năm sinh', 0],
    ]);

    const bumpAge = (namSinh?: number, tuoi?: number) => {
      const birth = birthYear(namSinh, tuoi, year);
      if (birth == null) {
        ageMap.set('Chưa rõ năm sinh', (ageMap.get('Chưa rõ năm sinh') || 0) + 1);
        return;
      }
      const age = year - birth;
      if (age < 18) ageMap.set('Dưới 18', (ageMap.get('Dưới 18') || 0) + 1);
      else if (age <= 35) ageMap.set('18–35', (ageMap.get('18–35') || 0) + 1);
      else if (age <= 59) ageMap.set('36–59', (ageMap.get('36–59') || 0) + 1);
      else ageMap.set('60 trở lên', (ageMap.get('60 trở lên') || 0) + 1);
    };

    for (const house of houses) {
      const members = house.members || [];
      thanhVien += members.length;
      const people = 1 + members.length;
      if (hasLocation(house)) withLocation += 1;
      if ((house.ghiChu || '').trim()) withNote += 1;
      if ((house.khuPho || '').trim()) withKhuPho += 1;
      if (birthYear(house.namSinh, house.tuoi, year) != null) withBirthYear += 1;
      if ((house.soDienThoai || '').trim()) withPhone += 1;

      const created = house.createdAt ? new Date(house.createdAt) : null;
      if (created && created >= thisMonthStart) newThisMonth += 1;
      else if (created && created >= lastMonthStart && created < thisMonthStart) newLastMonth += 1;

      const khuPho = (house.khuPho || '').trim() || 'Chưa ghi khu phố';
      const khu = khuPhoMap.get(khuPho) || { hoDan: 0, nhanKhau: 0 };
      khu.hoDan += 1;
      khu.nhanKhau += people;
      khuPhoMap.set(khuPho, khu);

      bumpAge(house.namSinh, house.tuoi);
      for (const member of members) {
        bumpAge(member.namSinh, member.tuoi);
        const quanHe = (member.quanHe || 'Khác').trim() || 'Khác';
        relationMap.set(quanHe, (relationMap.get(quanHe) || 0) + 1);
      }
    }

    const hoDan = houses.length;
    const nhanKhau = hoDan + thanhVien;
    const monthSlots = lastMonths(6);
    const monthly = monthSlots.map((slot) => {
      const inMonth = houses.filter((house) => inRange(house.createdAt, slot.start, slot.end));
      return {
        key: slot.key,
        label: slot.label,
        hoDan: inMonth.length,
        nhanKhau: inMonth.reduce((sum, house) => sum + 1 + (house.members?.length || 0), 0),
      };
    });

    const daily = lastDays(30).map((slot, index) => {
      const prevStart = dayOffset(slot.start, -30);
      const prevEnd = dayOffset(slot.end, -30);
      return {
        day: index + 1,
        label: slot.label,
        now: houses.filter((house) => inRange(house.createdAt, slot.start, slot.end)).length,
        prev: houses.filter((house) => inRange(house.createdAt, prevStart, prevEnd)).length,
      };
    });

    const recent = houses.slice(0, 8).map((house) => presentHouse(house, year));
    const payload = {
      role: user.role,
      hoDan,
      thanhVien,
      nhanKhau,
      avgPeople: hoDan ? Number((nhanKhau / hoDan).toFixed(1)) : 0,
      withLocation,
      withoutLocation: hoDan - withLocation,
      withNote,
      withKhuPho,
      withBirthYear,
      withPhone,
      newThisMonth,
      newLastMonth,
      recent,
      byKhuPho: [...khuPhoMap.entries()]
        .map(([name, row]) => ({ name, ...row }))
        .sort((a, b) => b.hoDan - a.hoDan)
        .slice(0, 8),
      byRelation: [...relationMap.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      byAge: [...ageMap.entries()].map(([label, count]) => ({ label, count })),
      monthly,
      daily,
      funnel: [
        { label: 'Hộ dân', value: hoDan },
        { label: 'Chủ hộ có SĐT', value: withPhone },
        { label: 'Có khu phố', value: withKhuPho },
        { label: 'Đã ghim vị trí', value: withLocation },
      ],
    };

    if (user.role !== 'BCH') return payload;

    const grouped = new Map<string, { householdCount: number; memberCount: number }>();
    for (const house of houses) {
      const id = String((house.managedBy as any)?._id || house.managedBy);
      const row = grouped.get(id) || { householdCount: 0, memberCount: 0 };
      row.householdCount += 1;
      row.memberCount += house.members?.length || 0;
      grouped.set(id, row);
    }

    const militia = await this.userModel
      .find({ role: 'DAN_QUAN' })
      .select('name username phone khuVuc active createdAt')
      .sort({ name: 1 })
      .lean();

    const danQuan = militia.map((item) => {
      const row = grouped.get(String(item._id));
      return {
        ...item,
        householdCount: row?.householdCount || 0,
        memberCount: row?.memberCount || 0,
      };
    });

    return {
      ...payload,
      monthly: monthSlots.map((slot, index) => ({
        ...monthly[index],
        danQuan: militia.filter((item) =>
          inRange((item as { createdAt?: Date }).createdAt, slot.start, slot.end),
        ).length,
      })),
      danQuanCount: danQuan.length,
      danQuanActive: danQuan.filter((item) => item.active).length,
      danQuanLocked: danQuan.filter((item) => !item.active).length,
      unassignedMilitia: danQuan.filter((item) => item.householdCount === 0).length,
      danQuan,
    };
  }
}

function birthYear(namSinh: number | undefined, tuoi: number | undefined, year: number) {
  if (typeof namSinh === 'number') return namSinh;
  if (typeof tuoi === 'number') return year - tuoi;
  return undefined;
}

function hasLocation(house: HouseLean) {
  return typeof house.lat === 'number' && typeof house.lng === 'number';
}

function inRange(value: Date | undefined, start: Date, end: Date) {
  if (!value) return false;
  const time = new Date(value).getTime();
  return time >= start.getTime() && time < end.getTime();
}

function lastMonths(count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return {
      key: `${start.getFullYear()}-${start.getMonth() + 1}`,
      label: MONTHS[start.getMonth()],
      start,
      end,
    };
  });
}

function lastDays(count: number) {
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(startToday);
    start.setDate(startToday.getDate() - (count - 1 - index));
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    return {
      label: `${start.getDate()}/${start.getMonth() + 1}`,
      start,
      end,
    };
  });
}

function dayOffset(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
}

function presentHouse(house: HouseLean, year: number) {
  return {
    ...house,
    namSinh: birthYear(house.namSinh, house.tuoi, year),
    khuPho: house.khuPho || '',
    members: (house.members || []).map((member) => ({
      ...member,
      namSinh: birthYear(member.namSinh, member.tuoi, year),
    })),
  };
}
