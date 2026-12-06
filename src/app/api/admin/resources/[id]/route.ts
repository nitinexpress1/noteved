import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdminApi } from "@/lib/api-helpers";
import { deletePdfFromCloudinary } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { resourceUpdateSchema } from "@/lib/validation";
import { Resource } from "@/models/Resource";
import { WebsiteSetting } from "@/models/WebsiteSetting";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = resourceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await Resource.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    const data = parsed.data;

    // Clean up replaced Cloudinary assets if PDFs were swapped
    if (
      data.cloudinaryPublicId &&
      existing.cloudinaryPublicId &&
      data.cloudinaryPublicId !== existing.cloudinaryPublicId
    ) {
      await deletePdfFromCloudinary(existing.cloudinaryPublicId);
    }
    if (
      data.originalCloudinaryPublicId &&
      existing.originalCloudinaryPublicId &&
      data.originalCloudinaryPublicId !== existing.originalCloudinaryPublicId
    ) {
      await deletePdfFromCloudinary(existing.originalCloudinaryPublicId);
    }
    if (
      data.solutionCloudinaryPublicId &&
      existing.solutionCloudinaryPublicId &&
      data.solutionCloudinaryPublicId !== existing.solutionCloudinaryPublicId
    ) {
      await deletePdfFromCloudinary(existing.solutionCloudinaryPublicId);
    }

    const updated = await Resource.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true }
    ).lean();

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

    return NextResponse.json({ resource: updated });
  } catch (err) {
    console.error("PATCH /api/admin/resources/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update resource." },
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
    return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
  }

  try {
    await connectDB();
    const existing = await Resource.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    await Promise.all([
      deletePdfFromCloudinary(existing.cloudinaryPublicId),
      deletePdfFromCloudinary(existing.originalCloudinaryPublicId),
      deletePdfFromCloudinary(existing.solutionCloudinaryPublicId),
      deletePdfFromCloudinary(existing.solutionOriginalCloudinaryPublicId),
    ]);

    await Resource.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/resources/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete resource." },
      { status: 500 }
    );
  }
}
