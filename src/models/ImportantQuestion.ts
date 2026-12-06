import mongoose, { Schema, type Model } from "mongoose";
import { PRIORITY_LEVELS, type PriorityLevel } from "@/lib/constants";

export interface IImportantQuestion {
  _id: mongoose.Types.ObjectId;
  university: string;
  course: string;
  semester: number;
  subject: string;
  subjectCode: string;
  unit?: string;
  question: string;
  marks?: number;
  appearedYears: string[];
  repetitions: number;
  priority: PriorityLevel;
  detailedAnswer: string;
  solutionPdfUrl?: string;
  solutionOriginalPdfUrl?: string;
  solutionCloudinaryPublicId?: string;
  isWatermarked: boolean;
  verifiedSource?: string;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ImportantQuestionSchema = new Schema<IImportantQuestion>(
  {
    university: { type: String, required: true, trim: true },
    course: { type: String, required: true, trim: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    subject: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true },
    unit: { type: String, default: "", trim: true },
    question: { type: String, required: true, trim: true },
    marks: { type: Number, default: 7 },
    appearedYears: { type: [String], default: [] },
    repetitions: { type: Number, default: 1, min: 1 },
    priority: {
      type: String,
      enum: PRIORITY_LEVELS,
      default: "Important",
    },
    detailedAnswer: { type: String, default: "", trim: true },
    solutionPdfUrl: { type: String, default: "", trim: true },
    solutionOriginalPdfUrl: { type: String, default: "", trim: true },
    solutionCloudinaryPublicId: { type: String, default: "", trim: true },
    isWatermarked: { type: Boolean, default: true },
    verifiedSource: { type: String, default: "", trim: true },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ImportantQuestionSchema.index({
  published: 1,
  university: 1,
  course: 1,
  semester: 1,
  subjectCode: 1,
  repetitions: -1,
});

export const ImportantQuestion: Model<IImportantQuestion> =
  mongoose.models.ImportantQuestion ||
  mongoose.model<IImportantQuestion>("ImportantQuestion", ImportantQuestionSchema);
