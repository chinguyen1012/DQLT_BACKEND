import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument } from 'mongoose';

export type HouseholdDocument = HydratedDocument<Household>;

@Schema({ _id: true })
export class HouseholdMember {
  @Prop({ required: true, trim: true })
  hoTen: string;

  @Prop()
  namSinh?: number;

  @Prop()
  tuoi?: number;

  @Prop({ required: true, trim: true })
  quanHe: string;

  @Prop({ default: '' })
  soDienThoai: string;
}

export const HouseholdMemberSchema =
  SchemaFactory.createForClass(HouseholdMember);

@Schema({ timestamps: true })
export class Household {
  @Prop({ required: true, trim: true })
  hoTen: string;

  @Prop()
  namSinh?: number;

  @Prop()
  tuoi?: number;

  @Prop({ default: '', trim: true })
  khuPho: string;

  @Prop({ required: true, trim: true })
  diaChi: string;

  @Prop({ required: true, trim: true })
  soDienThoai: string;

  @Prop({ default: '' })
  ghiChu: string;

  @Prop()
  lat?: number;

  @Prop()
  lng?: number;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  managedBy: mongoose.Types.ObjectId;

  @Prop({ type: [HouseholdMemberSchema], default: [] })
  members: HouseholdMember[];
}

export const HouseholdSchema = SchemaFactory.createForClass(Household);

HouseholdSchema.index({ hoTen: 1, diaChi: 1 });
