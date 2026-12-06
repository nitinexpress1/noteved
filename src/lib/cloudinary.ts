import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function getConfiguredCloudinary() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
    api_key: process.env.CLOUDINARY_API_KEY?.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
    secure: true,
  });
  return cloudinary;
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  bytes: number;
}

export async function uploadPdfBufferToCloudinary(
  buffer: Buffer,
  folder: string,
  filenameSlug: string
): Promise<CloudinaryUploadResult> {
  const client = getConfiguredCloudinary();
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const publicId = `${filenameSlug}_${uniqueSuffix}.pdf`;

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "raw",
        use_filename: false,
        overwrite: false,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed."));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deletePdfFromCloudinary(publicId?: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    const client = getConfiguredCloudinary();
    await client.uploader.destroy(publicId, { resource_type: "raw" });
  } catch (error) {
    console.error("Failed to delete Cloudinary asset:", publicId, error);
  }
}

export function createCloudinaryUploadSignature(folder: string, publicId: string) {
  const client = getConfiguredCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };
  const signature = client.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!.trim()
  );

  return {
    signature,
    timestamp,
    folder,
    publicId,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    apiKey: process.env.CLOUDINARY_API_KEY!.trim(),
  };
}
