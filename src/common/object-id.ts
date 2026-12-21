import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

export function assertObjectId(id: string, label = 'Mã') {
  if (!id || !Types.ObjectId.isValid(id)) {
    throw new BadRequestException(`${label} không hợp lệ`);
  }
}

export function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
