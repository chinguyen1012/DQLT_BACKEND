import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Array<'BCH' | 'DAN_QUAN'>) =>
  SetMetadata(ROLES_KEY, roles);
