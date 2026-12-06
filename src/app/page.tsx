import { StudentPortal } from "@/components/StudentPortal";
import {
  CREATOR_NAME,
  DEFAULT_EXAM_YEARS,
  DISCLAIMER_TEXT,
  INITIAL_COURSE,
  INITIAL_SUBJECTS,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/constants";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { Course } from "@/models/Course";
import { ImportantQuestion } from "@/models/ImportantQuestion";
import { Resource } from "@/models/Resource";
import { Subject } from "@/models/Subject";
import { WebsiteSetting } from "@/models/WebsiteSetting";
import type {
  CourseItem,
  ImportantQuestionItem,
  PublicSettings,
  ResourceItem,
  SubjectItem,
} from "@/types/noteved";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ resource?: string }>;
}) {
  const params = await searchParams;
  const sharedResourceId = params.resource;

  let courses: CourseItem[] = [INITIAL_COURSE];
  let subjects: SubjectItem[] = [...INITIAL_SUBJECTS];
  let resources: ResourceItem[] = [];
  let recentResources: ResourceItem[] = [];
  let questions: ImportantQuestionItem[] = [];
  let teacherNames: string[] = [];
  let examYears: string[] = DEFAULT_EXAM_YEARS;
  let settings: PublicSettings = {
    siteName: SITE_NAME,
    tagline: SITE_TAGLINE,
    creatorName: CREATOR_NAME,
    contactEmail: "contact@noteved.in",
    disclaimerText: DISCLAIMER_TEXT,
  };

  if (isMongoConfigured()) {
    try {
      await connectDB();
      await ensureInitialData();

      const [
        dbCourses,
        dbSubjects,
        dbResources,
        dbRecent,
        dbQuestions,
        dbSettings,
        distinctTeachers,
        distinctYears,
      ] = await Promise.all([
        Course.find({ isActive: true }).sort({ university: 1, course: 1 }).lean(),
        Subject.find({ isActive: true })
          .sort({ semester: 1, order: 1, code: 1 })
          .lean(),
        Resource.find({ published: true })
          .select("-originalPdfUrl -originalCloudinaryPublicId -solutionOriginalPdfUrl -solutionOriginalCloudinaryPublicId")
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
        Resource.find({ published: true })
          .select("-originalPdfUrl -originalCloudinaryPublicId -solutionOriginalPdfUrl -solutionOriginalCloudinaryPublicId")
          .sort({ createdAt: -1 })
          .limit(6)
          .lean(),
        ImportantQuestion.find({ published: true })
          .select("-solutionOriginalPdfUrl")
          .sort({ repetitions: -1, createdAt: -1 })
          .limit(50)
          .lean(),
        WebsiteSetting.findOne({ key: "primary" }).select("-reports").lean(),
        Resource.distinct("teacherName", {
          published: true,
          teacherName: { $nin: ["", null] },
        }),
        Resource.distinct("examYear", {
          published: true,
          examYear: { $nin: ["", null] },
        }),
      ]);

      if (dbCourses.length > 0) {
        courses = JSON.parse(JSON.stringify(dbCourses));
      }
      if (dbSubjects.length > 0) {
        subjects = JSON.parse(JSON.stringify(dbSubjects));
      }
      resources = JSON.parse(JSON.stringify(dbResources));
      recentResources = JSON.parse(JSON.stringify(dbRecent));
      questions = JSON.parse(JSON.stringify(dbQuestions));

      teacherNames = Array.from(
        new Set([...(dbSettings?.teacherNames || []), ...distinctTeachers])
      )
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

      examYears = Array.from(
        new Set([...(dbSettings?.examYears || DEFAULT_EXAM_YEARS), ...distinctYears])
      )
        .filter(Boolean)
        .sort((a, b) => b.localeCompare(a));

      if (dbSettings) {
        settings = {
          siteName: dbSettings.siteName || SITE_NAME,
          tagline: dbSettings.tagline || SITE_TAGLINE,
          creatorName: dbSettings.creatorName || CREATOR_NAME,
          contactEmail: dbSettings.contactEmail || "contact@noteved.in",
          disclaimerText: dbSettings.disclaimerText || DISCLAIMER_TEXT,
        };
      }
    } catch (error) {
      console.error("Failed to fetch initial portal data:", error);
    }
  }

  return (
    <StudentPortal
      initialCourses={courses}
      initialSubjects={subjects}
      initialResources={resources}
      initialRecent={recentResources}
      initialQuestions={questions}
      initialTeachers={teacherNames}
      initialYears={examYears}
      initialSettings={settings}
      sharedResourceId={sharedResourceId}
    />
  );
}
