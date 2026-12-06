import mongoose, { Schema, type Model } from "mongoose";
import {
  CREATOR_NAME,
  DEFAULT_EXAM_YEARS,
  DISCLAIMER_TEXT,
  SITE_NAME,
  SITE_TAGLINE,
  WATERMARK_TEXT,
} from "@/lib/constants";

export interface IContentReport {
  resourceId?: string;
  resourceTitle?: string;
  reason: string;
  details: string;
  reporterEmail?: string;
  reportedAt: Date;
}

export interface IWebsiteSetting {
  _id: mongoose.Types.ObjectId;
  key: string;
  siteName: string;
  tagline: string;
  creatorName: string;
  watermarkText: string;
  contactEmail: string;
  disclaimerText: string;
  teacherNames: string[];
  examYears: string[];
  reports: IContentReport[];
  createdAt: Date;
  updatedAt: Date;
}

const WebsiteSettingSchema = new Schema<IWebsiteSetting>(
  {
    key: { type: String, required: true, unique: true, default: "primary" },
    siteName: { type: String, default: SITE_NAME },
    tagline: { type: String, default: SITE_TAGLINE },
    creatorName: { type: String, default: CREATOR_NAME },
    watermarkText: { type: String, default: WATERMARK_TEXT },
    contactEmail: { type: String, default: "contact@noteved.in" },
    disclaimerText: { type: String, default: DISCLAIMER_TEXT },
    teacherNames: { type: [String], default: [] },
    examYears: { type: [String], default: DEFAULT_EXAM_YEARS },
    reports: {
      type: [
        {
          resourceId: String,
          resourceTitle: String,
          reason: { type: String, required: true },
          details: { type: String, default: "" },
          reporterEmail: String,
          reportedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const WebsiteSetting: Model<IWebsiteSetting> =
  mongoose.models.WebsiteSetting ||
  mongoose.model<IWebsiteSetting>("WebsiteSetting", WebsiteSettingSchema);
