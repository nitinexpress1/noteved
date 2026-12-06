import { z } from "zod";
import {
  PERMISSION_STATUSES,
  PRIORITY_LEVELS,
  RESOURCE_CATEGORIES,
} from "@/lib/constants";

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const pdfLocationSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      v.startsWith("gridfs://"),
    "Valid PDF URL is required"
  );

const optionalPdfLocationSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      v.startsWith("gridfs://"),
    "Valid PDF URL is required"
  )
  .optional()
  .default("");

export const resourceCreateSchema = z.object({
  title: z.string().trim().min(2, "Resource title is required").max(200),
  description: z.string().trim().max(2000).optional().default(""),
  university: z.string().trim().min(2).max(100),
  course: z.string().trim().min(1).max(100),
  semester: z.coerce.number().int().min(1).max(12),
  subject: z.string().trim().min(2).max(200),
  subjectCode: z.string().trim().min(2).max(30).transform((v) => v.toUpperCase()),
  category: z.enum(RESOURCE_CATEGORIES),
  unit: z.string().trim().max(50).optional().default(""),
  teacherName: z.string().trim().max(120).optional().default(""),
  academicSession: z.string().trim().max(40).optional().default(""),
  examYear: z.string().trim().max(20).optional().default(""),
  examSession: z.string().trim().max(60).optional().default(""),
  tags: z.array(z.string().trim().max(50)).max(20).optional().default([]),
  pdfUrl: pdfLocationSchema,
  originalPdfUrl: optionalPdfLocationSchema,
  cloudinaryPublicId: z.string().trim().max(300).optional().default(""),
  originalCloudinaryPublicId: z.string().trim().max(300).optional().default(""),
  fileSize: z.coerce.number().int().nonnegative().optional().default(0),
  solutionPdfUrl: optionalPdfLocationSchema,
  solutionOriginalPdfUrl: optionalPdfLocationSchema,
  solutionCloudinaryPublicId: z.string().trim().max(300).optional().default(""),
  solutionOriginalCloudinaryPublicId: z.string().trim().max(300).optional().default(""),
  solutionFileSize: z.coerce.number().int().nonnegative().optional().default(0),
  attribution: z.string().trim().max(200).optional().default(""),
  permissionStatus: z.enum(PERMISSION_STATUSES).default("authorized_watermark"),
  isWatermarked: z.boolean().default(true),
  published: z.boolean().default(true),
});

export const resourceUpdateSchema = resourceCreateSchema.partial();

export const importantQuestionSchema = z.object({
  university: z.string().trim().min(2).max(100),
  course: z.string().trim().min(1).max(100),
  semester: z.coerce.number().int().min(1).max(12),
  subject: z.string().trim().min(2).max(200),
  subjectCode: z.string().trim().min(2).max(30).transform((v) => v.toUpperCase()),
  unit: z.string().trim().max(50).optional().default(""),
  question: z.string().trim().min(5, "Question text is required").max(2000),
  marks: z.coerce.number().int().min(1).max(100).optional().default(7),
  appearedYears: z.array(z.string().trim().max(20)).max(20).default([]),
  repetitions: z.coerce.number().int().min(1).max(50).default(1),
  priority: z.enum(PRIORITY_LEVELS).default("Important"),
  detailedAnswer: z.string().trim().max(15000).optional().default(""),
  solutionPdfUrl: optionalPdfLocationSchema,
  solutionOriginalPdfUrl: optionalPdfLocationSchema,
  solutionCloudinaryPublicId: z.string().trim().max(300).optional().default(""),
  isWatermarked: z.boolean().default(true),
  verifiedSource: z.string().trim().max(300).optional().default(""),
  published: z.boolean().default(true),
});

export const reportSchema = z.object({
  resourceId: z.string().trim().max(100).optional().default(""),
  resourceTitle: z.string().trim().max(200).optional().default(""),
  reason: z.string().trim().min(3, "Please select or enter a reason").max(150),
  details: z.string().trim().min(5, "Please describe the issue or inquiry").max(2000),
  reporterEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")).default(""),
});
