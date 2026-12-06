import { NextResponse } from "next/server";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import {
  CREATOR_NAME,
  DEFAULT_EXAM_YEARS,
  DISCLAIMER_TEXT,
  INITIAL_COURSE,
  INITIAL_SUBJECTS,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/constants";
import { Course } from "@/models/Course";
import { Resource } from "@/models/Resource";
import { Subject } from "@/models/Subject";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json({
      configured: false,
      courses: [INITIAL_COURSE],
      subjects: INITIAL_SUBJECTS,
      teacherNames: [],
      examYears: DEFAULT_EXAM_YEARS,
      settings: {
        siteName: SITE_NAME,
        tagline: SITE_TAGLINE,
        creatorName: CREATOR_NAME,
        contactEmail: "contact@noteved.in",
        disclaimerText: DISCLAIMER_TEXT,
      },
    });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const [courses, subjects, settings, resourceTeachers, resourceYears] =
      await Promise.all([
        Course.find({ isActive: true }).sort({ university: 1, course: 1 }).lean(),
        Subject.find({ isActive: true })
          .sort({ semester: 1, order: 1, code: 1 })
          .lean(),
        WebsiteSetting.findOne({ key: "primary" })
          .select("-reports")
          .lean(),
        Resource.distinct("teacherName", {
          published: true,
          teacherName: { $nin: ["", null] },
        }),
        Resource.distinct("examYear", {
          published: true,
          examYear: { $nin: ["", null] },
        }),
      ]);

    const mergedTeachers = Array.from(
      new Set([...(settings?.teacherNames || []), ...resourceTeachers])
    )
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    const mergedYears = Array.from(
      new Set([...(settings?.examYears || DEFAULT_EXAM_YEARS), ...resourceYears])
    )
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a));

    return NextResponse.json(
      {
        configured: true,
        courses,
        subjects,
        teacherNames: mergedTeachers,
        examYears: mergedYears,
        settings: {
          siteName: settings?.siteName || SITE_NAME,
          tagline: settings?.tagline || SITE_TAGLINE,
          creatorName: settings?.creatorName || CREATOR_NAME,
          contactEmail: settings?.contactEmail || "contact@noteved.in",
          disclaimerText: settings?.disclaimerText || DISCLAIMER_TEXT,
        },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("GET /api/academic error:", error);
    return NextResponse.json(
      { error: "Failed to load academic structure." },
      { status: 500 }
    );
  }
}
