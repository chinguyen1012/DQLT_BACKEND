import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  username: string;

  @Prop({ required: true })
  password: string;

  @Prop({ default: '' })
  phone: string;

  @Prop({ required: true, enum: ['BCH', 'DAN_QUAN'], index: true })
  role: 'BCH' | 'DAN_QUAN';

  @Prop({ default: '' })
  khuVuc: string;

  @Prop({ default: '' })
  ghiChu: string;

  @Prop({ default: true })
  active: boolean;

  @Prop({ default: 0 })
  loginFailedCount: number;

  @Prop({ type: Date, default: null })
  lockedUntil?: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
