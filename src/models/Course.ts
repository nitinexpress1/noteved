import mongoose, { Schema, type Model } from "mongoose";

export interface ICourse {
  _id: mongoose.Types.ObjectId;
  university: string;
  course: string;
  courseFullName: string;
  semesters: number[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CourseSchema = new Schema<ICourse>(
  {
    university: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    courseFullName: { type: String, default: "", trim: true },
    semesters: { type: [Number], default: [1] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CourseSchema.index({ university: 1, course: 1 }, { unique: true });

export const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>("Course", CourseSchema);
