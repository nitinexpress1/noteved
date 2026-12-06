import bcrypt from "bcryptjs";
import { connectDB, isMongoConfigured } from "@/lib/db";
import {
  CREATOR_NAME,
  DEFAULT_EXAM_YEARS,
  DISCLAIMER_TEXT,
  INITIAL_COURSE,
  INITIAL_SUBJECTS,
  SITE_NAME,
  SITE_TAGLINE,
  WATERMARK_TEXT,
} from "@/lib/constants";
import { Admin } from "@/models/Admin";
import { Course } from "@/models/Course";
import { Subject } from "@/models/Subject";
import { WebsiteSetting } from "@/models/WebsiteSetting";

let seedPromise: Promise<void> | null = null;

export async function ensureInitialData(): Promise<void> {
  if (!isMongoConfigured()) return;

  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    try {
      await connectDB();

      // Seed default course (AKTU MCA Sem 1) if no courses exist
      const courseCount = await Course.countDocuments();
      if (courseCount === 0) {
        await Course.create(INITIAL_COURSE);
      }

      // Seed initial subjects if no subjects exist
      const subjectCount = await Subject.countDocuments();
      if (subjectCount === 0) {
        await Subject.insertMany(INITIAL_SUBJECTS);
      }

      // Seed website settings if missing
      const settingsExists = await WebsiteSetting.findOne({ key: "primary" }).lean();
      if (!settingsExists) {
        await WebsiteSetting.create({
          key: "primary",
          siteName: SITE_NAME,
          tagline: SITE_TAGLINE,
          creatorName: CREATOR_NAME,
          watermarkText: WATERMARK_TEXT,
          contactEmail: process.env.ADMIN_EMAIL || "contact@noteved.in",
          disclaimerText: DISCLAIMER_TEXT,
          teacherNames: [],
          examYears: DEFAULT_EXAM_YEARS,
          reports: [],
        });
      }

      // Seed initial admin account strictly from environment variables (never hardcoded)
      const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const envPasswordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const envInitialPassword = process.env.ADMIN_INITIAL_PASSWORD?.trim();

      if (adminEmail && (envPasswordHash || envInitialPassword)) {
        const existingAdmin = await Admin.findOne({ email: adminEmail }).lean();
        if (!existingAdmin) {
          const passwordHash = envPasswordHash
            ? envPasswordHash
            : await bcrypt.hash(envInitialPassword as string, 12);

          await Admin.create({
            email: adminEmail,
            passwordHash,
            name: CREATOR_NAME,
            role: "admin",
          });
        }
      }
    } catch (error) {
      // Reset promise on failure so future calls can retry
      seedPromise = null;
      console.error("Failed to run initial seed:", error);
    }
  })();

  return seedPromise;
}
