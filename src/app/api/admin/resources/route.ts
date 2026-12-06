import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-helpers";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { ensureInitialData } from "@/lib/seed";
import { escapeRegex, resourceCreateSchema } from "@/lib/validation";
import { Resource } from "@/models/Resource";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isMongoConfigured()) {
    return NextResponse.json({ resources: [], total: 0 });
  }

  try {
    await connectDB();
    await ensureInitialData();

    const { searchParams } = new URL(request.url);
    const subjectCode = searchParams.get("subjectCode")?.trim();
    const category = searchParams.get("category")?.trim();
    const published = searchParams.get("published")?.trim();
    const q = searchParams.get("q")?.trim();

    const filter: Record<string, unknown> = {};
    if (subjectCode && subjectCode !== "ALL") {
      filter.subjectCode = subjectCode.toUpperCase();
    }
    if (category && category !== "ALL") {
      filter.category = category;
    }
    if (published === "true") filter.published = true;
    if (published === "false") filter.published = false;
    if (q) {
      const regex = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { title: regex },
        { subject: regex },
        { subjectCode: regex },
        { teacherName: regex },
        { category: regex },
        { examYear: regex },
        { tags: regex },
      ];
    }

    const resources = await Resource.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ resources, total: resources.length });
  } catch (err) {
    console.error("GET /api/admin/resources error:", err);
    return NextResponse.json(
      { error: "Failed to load resources." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB Atlas is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = resourceCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid resource payload." },
        { status: 400 }
      );
    }

    await connectDB();
    const data = parsed.data;
    const created = await Resource.create(data);

    // Keep teacher names & exam years lists synced in WebsiteSetting
    const addToSet: Record<string, string> = {};
    if (data.teacherName) addToSet.teacherNames = data.teacherName;
    if (data.examYear) addToSet.examYears = data.examYear;
    if (Object.keys(addToSet).length > 0) {
      await WebsiteSetting.updateOne(
        { key: "primary" },
        { $addToSet: addToSet },
        { upsert: true }
      );
    }

    return NextResponse.json({ resource: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/resources error:", err);
    return NextResponse.json(
      { error: "Failed to create resource." },
      { status: 500 }
    );
  }
}
