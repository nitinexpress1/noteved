import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdminApi } from "@/lib/api-helpers";
import { deletePdfFromCloudinary } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { deletePdfFromGridFS } from "@/lib/gridfs";
import { importantQuestionSchema } from "@/lib/validation";
import { ImportantQuestion } from "@/models/ImportantQuestion";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid question ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = importantQuestionSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    await connectDB();
    const updated = await ImportantQuestion.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true }
    ).lean();
    if (!updated) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }
    return NextResponse.json({ question: updated });
  } catch (err) {
    console.error("PATCH /api/admin/important-questions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update question." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid question ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const existing = await ImportantQuestion.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }
    if (existing.solutionCloudinaryPublicId) {
      if (existing.solutionCloudinaryPublicId.startsWith("gridfs:")) {
        await deletePdfFromGridFS(existing.solutionCloudinaryPublicId);
      } else {
        await deletePdfFromCloudinary(existing.solutionCloudinaryPublicId);
      }
    }
    await ImportantQuestion.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/important-questions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete question." },
      { status: 500 }
    );
  }
}
