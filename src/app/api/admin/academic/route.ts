import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdminApi } from "@/lib/api-helpers";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { Course } from "@/models/Course";
import { Subject } from "@/models/Subject";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isMongoConfigured()) {
    return NextResponse.json({
      courses: [],
      subjects: [],
      settings: null,
    });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const [courses, subjects, settings] = await Promise.all([
      Course.find().sort({ university: 1, course: 1 }).lean(),
      Subject.find().sort({ university: 1, course: 1, semester: 1, order: 1, code: 1 }).lean(),
      WebsiteSetting.findOne({ key: "primary" }).lean(),
    ]);

    return NextResponse.json({ courses, subjects, settings });
  } catch (err) {
    console.error("GET /api/admin/academic error:", err);
    return NextResponse.json(
      { error: "Failed to load academic data." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    await connectDB();
    const body = await request.json();
    const action = body.action as string;

    if (action === "create_course") {
      const university = String(body.university || "").trim();
      const course = String(body.course || "").trim();
      const courseFullName = String(body.courseFullName || "").trim();
      const semesters = Array.isArray(body.semesters)
        ? body.semesters.map((s: unknown) => Number(s)).filter((n: number) => n >= 1 && n <= 12)
        : [1];

      if (!university || !course) {
        return NextResponse.json(
          { error: "University and course name are required." },
          { status: 400 }
        );
      }

      const created = await Course.create({
        university,
        course,
        courseFullName,
        semesters: semesters.length ? semesters : [1],
        isActive: true,
      });
      return NextResponse.json({ course: created }, { status: 201 });
    }

    if (action === "add_semester") {
      const courseId = String(body.courseId || "");
      const semester = Number(body.semester);
      if (!mongoose.Types.ObjectId.isValid(courseId) || Number.isNaN(semester) || semester < 1 || semester > 12) {
        return NextResponse.json({ error: "Invalid course or semester." }, { status: 400 });
      }
      const updated = await Course.findByIdAndUpdate(
        courseId,
        { $addToSet: { semesters: semester } },
        { new: true }
      ).lean();
      return NextResponse.json({ course: updated });
    }

    if (action === "create_subject") {
      const university = String(body.university || "").trim();
      const course = String(body.course || "").trim();
      const semester = Number(body.semester);
      const code = String(body.code || "").trim().toUpperCase();
      const name = String(body.name || "").trim();
      const order = Number(body.order) || 0;

      if (!university || !course || Number.isNaN(semester) || !code || !name) {
        return NextResponse.json(
          { error: "All subject fields (university, course, semester, code, name) are required." },
          { status: 400 }
        );
      }

      const created = await Subject.create({
        university,
        course,
        semester,
        code,
        name,
        order,
        isActive: true,
      });

      // Ensure semester exists on parent Course
      await Course.updateOne(
        { university, course },
        { $addToSet: { semesters: semester } }
      );

      return NextResponse.json({ subject: created }, { status: 201 });
    }

    if (action === "update_settings") {
      const updates: Record<string, unknown> = {};
      if (typeof body.siteName === "string") updates.siteName = body.siteName.trim();
      if (typeof body.tagline === "string") updates.tagline = body.tagline.trim();
      if (typeof body.contactEmail === "string") updates.contactEmail = body.contactEmail.trim();
      if (typeof body.disclaimerText === "string") updates.disclaimerText = body.disclaimerText.trim();
      if (Array.isArray(body.teacherNames)) {
        updates.teacherNames = body.teacherNames
          .map((t: unknown) => String(t).trim())
          .filter(Boolean);
      }
      if (Array.isArray(body.examYears)) {
        updates.examYears = body.examYears
          .map((y: unknown) => String(y).trim())
          .filter(Boolean);
      }

      const settings = await WebsiteSetting.findOneAndUpdate(
        { key: "primary" },
        { $set: updates },
        { new: true, upsert: true }
      ).lean();

      return NextResponse.json({ settings });
    }

    return NextResponse.json({ error: "Unsupported academic action." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/admin/academic error:", err);
    return NextResponse.json(
      { error: "Failed to save academic update." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    await connectDB();
    const body = await request.json();
    const type = body.type as string;
    const id = String(body.id || "");

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    if (type === "subject") {
      const updates: Record<string, unknown> = {};
      if (typeof body.code === "string") updates.code = body.code.trim().toUpperCase();
      if (typeof body.name === "string") updates.name = body.name.trim();
      if (body.semester !== undefined) updates.semester = Number(body.semester);
      if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
      const subject = await Subject.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return NextResponse.json({ subject });
    }

    if (type === "course") {
      const updates: Record<string, unknown> = {};
      if (typeof body.university === "string") updates.university = body.university.trim();
      if (typeof body.course === "string") updates.course = body.course.trim();
      if (typeof body.courseFullName === "string") updates.courseFullName = body.courseFullName.trim();
      if (Array.isArray(body.semesters)) {
        updates.semesters = body.semesters.map(Number).filter((n: number) => n >= 1 && n <= 12);
      }
      if (typeof body.isActive === "boolean") updates.isActive = body.isActive;
      const course = await Course.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      return NextResponse.json({ course });
    }

    return NextResponse.json({ error: "Invalid update type." }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/admin/academic error:", err);
    return NextResponse.json({ error: "Failed to update record." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id") || "";

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    if (type === "subject") {
      await Subject.deleteOne({ _id: id });
      return NextResponse.json({ success: true });
    }
    if (type === "course") {
      await Course.deleteOne({ _id: id });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid delete type." }, { status: 400 });
  } catch (err) {
    console.error("DELETE /api/admin/academic error:", err);
    return NextResponse.json({ error: "Failed to delete record." }, { status: 500 });
  }
}
