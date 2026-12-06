import mongoose, { Schema, type Model } from "mongoose";
import {
  PERMISSION_STATUSES,
  RESOURCE_CATEGORIES,
  type PermissionStatus,
  type ResourceCategory,
} from "@/lib/constants";

export interface IResource {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  university: string;
  course: string;
  semester: number;
  subject: string;
  subjectCode: string;
  category: ResourceCategory;
  unit?: string;
  teacherName?: string;
  academicSession?: string;
  examYear?: string;
  examSession?: string;
  tags: string[];
  pdfUrl: string;
  originalPdfUrl?: string;
  cloudinaryPublicId?: string;
  originalCloudinaryPublicId?: string;
  fileSize: number;
  solutionPdfUrl?: string;
  solutionOriginalPdfUrl?: string;
  solutionCloudinaryPublicId?: string;
  solutionOriginalCloudinaryPublicId?: string;
  solutionFileSize?: number;
  attribution?: string;
  permissionStatus: PermissionStatus;
  isWatermarked: boolean;
  downloadCount: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ResourceSchema = new Schema<IResource>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    university: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    subject: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    category: {
      type: String,
      required: true,
      enum: RESOURCE_CATEGORIES,
    },
    unit: { type: String, default: "", trim: true },
    teacherName: { type: String, default: "", trim: true },
    academicSession: { type: String, default: "", trim: true },
    examYear: { type: String, default: "", trim: true },
    examSession: { type: String, default: "", trim: true },
    tags: { type: [String], default: [] },
    pdfUrl: { type: String, required: true, trim: true },
    originalPdfUrl: { type: String, default: "", trim: true },
    cloudinaryPublicId: { type: String, default: "", trim: true },
    originalCloudinaryPublicId: { type: String, default: "", trim: true },
    fileSize: { type: Number, default: 0 },
    solutionPdfUrl: { type: String, default: "", trim: true },
    solutionOriginalPdfUrl: { type: String, default: "", trim: true },
    solutionCloudinaryPublicId: { type: String, default: "", trim: true },
    solutionOriginalCloudinaryPublicId: { type: String, default: "", trim: true },
    solutionFileSize: { type: Number, default: 0 },
    attribution: { type: String, default: "", trim: true },
    permissionStatus: {
      type: String,
      enum: PERMISSION_STATUSES,
      default: "authorized_watermark",
    },
    isWatermarked: { type: Boolean, default: true },
    downloadCount: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ResourceSchema.index({
  published: 1,
  university: 1,
  course: 1,
  semester: 1,
  subjectCode: 1,
  category: 1,
});
ResourceSchema.index({ published: 1, teacherName: 1 });
ResourceSchema.index({ published: 1, examYear: 1 });
ResourceSchema.index({ published: 1, createdAt: -1 });
ResourceSchema.index(
  {
    title: "text",
    description: "text",
    subject: "text",
    subjectCode: "text",
    teacherName: "text",
    category: "text",
    examYear: "text",
    tags: "text",
  },
  {
    weights: {
      title: 10,
      subjectCode: 8,
      subject: 7,
      teacherName: 6,
      category: 5,
      tags: 5,
      examYear: 4,
      description: 2,
    },
  }
);

export const Resource: Model<IResource> =
  mongoose.models.Resource || mongoose.model<IResource>("Resource", ResourceSchema);
