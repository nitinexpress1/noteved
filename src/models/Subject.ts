import mongoose, { Schema, type Model } from "mongoose";

export interface ISubject {
  _id: mongoose.Types.ObjectId;
  university: string;
  course: string;
  semester: number;
  code: string;
  name: string;
  shortDescription?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SubjectSchema = new Schema<ISubject>(
  {
    university: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    shortDescription: { type: String, default: "", trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

SubjectSchema.index(
  { university: 1, course: 1, semester: 1, code: 1 },
  { unique: true }
);
SubjectSchema.index({ university: 1, course: 1, semester: 1, order: 1 });

export const Subject: Model<ISubject> =
  mongoose.models.Subject || mongoose.model<ISubject>("Subject", SubjectSchema);
