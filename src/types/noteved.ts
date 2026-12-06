import type { PermissionStatus, PriorityLevel, ResourceCategory } from "@/lib/constants";

export interface CourseItem {
  _id?: string;
  university: string;
  course: string;
  courseFullName: string;
  semesters: number[];
  isActive: boolean;
}

export interface SubjectItem {
  _id?: string;
  university: string;
  course: string;
  semester: number;
  code: string;
  name: string;
  shortDescription?: string;
  order?: number;
  isActive?: boolean;
}

export interface ResourceItem {
  _id: string;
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
  fileSize: number;
  solutionPdfUrl?: string;
  solutionFileSize?: number;
  attribution?: string;
  permissionStatus: PermissionStatus;
  isWatermarked: boolean;
  downloadCount: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ImportantQuestionItem {
  _id: string;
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
  isWatermarked: boolean;
  verifiedSource?: string;
  published: boolean;
  createdAt: string;
}

export interface PublicSettings {
  siteName: string;
  tagline: string;
  creatorName: string;
  contactEmail: string;
  disclaimerText: string;
}
