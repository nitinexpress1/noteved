import { Readable } from "node:stream";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

const BUCKET_NAME = "noteved_pdfs";

async function getBucket() {
  await connectDB();
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB database handle is not ready.");
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

export async function uploadPdfBufferToGridFS(
  buffer: Buffer,
  filename: string
): Promise<{ url: string; publicId: string; bytes: number }> {
  const bucket = await getBucket();

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType: "application/pdf",
    });

    uploadStream.on("error", (err) => reject(err));
    uploadStream.on("finish", () => {
      const idStr = uploadStream.id.toString();
      resolve({
        url: `gridfs://${idStr}`,
        publicId: `gridfs:${idStr}`,
        bytes: buffer.byteLength,
      });
    });

    Readable.from(buffer).pipe(uploadStream);
  });
}

export async function openGridFSPdfStream(gridfsUrl: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  bytes?: number;
} | null> {
  const rawId = gridfsUrl.replace(/^gridfs:\/\//, "").trim();
  if (!mongoose.Types.ObjectId.isValid(rawId)) return null;

  const bucket = await getBucket();
  const objectId = new mongoose.Types.ObjectId(rawId);
  const files = await bucket.find({ _id: objectId }).toArray();
  if (!files.length) return null;

  const nodeStream = bucket.openDownloadStream(objectId);
  const webStream = new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer) => {
        controller.enqueue(new Uint8Array(chunk));
      });
      nodeStream.on("end", () => controller.close());
      nodeStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      nodeStream.destroy();
    },
  });

  return {
    stream: webStream,
    bytes: files[0].length,
  };
}

export async function deletePdfFromGridFS(idOrUrl?: string): Promise<void> {
  if (!idOrUrl) return;
  const rawId = idOrUrl
    .replace(/^gridfs:\/\//, "")
    .replace(/^gridfs:/, "")
    .trim();
  if (!mongoose.Types.ObjectId.isValid(rawId)) return;

  try {
    const bucket = await getBucket();
    await bucket.delete(new mongoose.Types.ObjectId(rawId));
  } catch (err) {
    console.error("Failed to delete GridFS PDF:", rawId, err);
  }
}
