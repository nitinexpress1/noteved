export const SITE_NAME = "NoteVed";
export const SITE_TAGLINE = "Everything You Need to Prepare.";
export const CREATOR_NAME = "Nitin Pal";
export const WATERMARK_TEXT = "NitinNotes | Created by Nitin Pal";
export const FOOTER_QUOTE = "Making examination preparation easier for every student.";
export const DISCLAIMER_TEXT =
  "NoteVed is an independent educational resource website and is not an official AKTU or college website.";

export const RESOURCE_CATEGORIES = [
  "Complete Notes",
  "Unit-wise Notes",
  "Teacher Notes",
  "Handwritten Notes",
  "Short Notes",
  "Previous Year Question Papers",
  "Solved Previous Year Papers",
  "Important Questions",
  "Repeated Questions",
  "Sample Papers",
  "Sample Papers with Solutions",
  "Revision Notes",
  "Syllabus",
  "Practical Files",
  "Viva Questions",
  "MCQ Questions",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const PRIORITY_LEVELS = [
  "Very Important",
  "Important",
  "Moderate",
] as const;

export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const PERMISSION_STATUSES = [
  "authorized_watermark",
  "authorized_no_modify",
  "pending",
] as const;

export type PermissionStatus = (typeof PERMISSION_STATUSES)[number];

export const MAX_PDF_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const SERVER_UPLOAD_LIMIT_BYTES = 4 * 1024 * 1024; // 4 MB Vercel body limit

export const INITIAL_COURSE = {
  university: "AKTU",
  course: "MCA",
  courseFullName: "Master of Computer Applications",
  semesters: [1],
  isActive: true,
};

export const INITIAL_SUBJECTS = [
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC101",
    name: "Fundamentals of Computers and Emerging Technologies",
    order: 1,
    isActive: true,
  },
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC102",
    name: "Problem Solving Using C",
    order: 2,
    isActive: true,
  },
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC103",
    name: "Principles of Management and Communication",
    order: 3,
    isActive: true,
  },
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC104",
    name: "Discrete Mathematics",
    order: 4,
    isActive: true,
  },
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC105",
    name: "Computer Organization and Architecture",
    order: 5,
    isActive: true,
  },
  {
    university: "AKTU",
    course: "MCA",
    semester: 1,
    code: "BMC106",
    name: "Cyber Security",
    order: 6,
    isActive: true,
  },
] as const;

export const DEFAULT_EXAM_YEARS = ["2025", "2024", "2023", "2022", "2021"];
