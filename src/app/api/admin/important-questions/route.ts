import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/api-helpers";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { importantQuestionSchema } from "@/lib/validation";
import { ImportantQuestion } from "@/models/ImportantQuestion";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!isMongoConfigured()) {
    return NextResponse.json({ questions: [] });
  }

  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const subjectCode = searchParams.get("subjectCode")?.trim();

    const filter: Record<string, unknown> = {};
    if (subjectCode && subjectCode !== "ALL") {
      filter.subjectCode = subjectCode.toUpperCase();
    }

    const questions = await ImportantQuestion.find(filter)
      .sort({ repetitions: -1, createdAt: -1 })
      .limit(200)
      .lean();

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("GET /api/admin/important-questions error:", err);
    return NextResponse.json(
      { error: "Failed to load important questions." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = importantQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question payload." },
        { status: 400 }
      );
    }

    await connectDB();
    const created = await ImportantQuestion.create(parsed.data);
    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/important-questions error:", err);
    return NextResponse.json(
      { error: "Failed to create important question." },
      { status: 500 }
    );
  }
}
