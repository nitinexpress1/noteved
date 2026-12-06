import { v2 as cloudinary } from "cloudinary";

interface CloudinaryCreds {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function getCloudinaryCredentials(): CloudinaryCreds | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  const rawUrl = process.env.CLOUDINARY_URL?.trim();
  if (rawUrl && rawUrl.startsWith("cloudinary://")) {
    try {
      const parsed = new URL(rawUrl);
      const urlKey = decodeURIComponent(parsed.username || "");
      const urlSecret = decodeURIComponent(parsed.password || "");
      const urlCloud = parsed.hostname || "";
      if (
        urlKey &&
        urlSecret &&
        urlCloud &&
        !urlKey.includes("<") &&
        !urlSecret.includes("<")
      ) {
        return { cloudName: urlCloud, apiKey: urlKey, apiSecret: urlSecret };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(getCloudinaryCredentials());
}

function getConfiguredCloudinary() {
  const creds = getCloudinaryCredentials();
  if (!creds) {
    throw new Error(
      "Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or a valid CLOUDINARY_URL)."
    );
  }
  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
  });
  return { client: cloudinary, creds };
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
  const { client } = getConfiguredCloudinary();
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
    const { client } = getConfiguredCloudinary();
    await client.uploader.destroy(publicId, { resource_type: "raw" });
  } catch (error) {
    console.error("Failed to delete Cloudinary asset:", publicId, error);
  }
}

export function createCloudinaryUploadSignature(folder: string, publicId: string) {
  const { client, creds } = getConfiguredCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };
  const signature = client.utils.api_sign_request(paramsToSign, creds.apiSecret);

  return {
    signature,
    timestamp,
    folder,
    publicId,
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
  };
}
