import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getAdminUser } from "@/lib/admin-auth";
import { can } from "@/lib/teamAccess";

// Neon Object Storage (S3-compatible). Credentials/endpoint/region come from the AWS_* env vars; path-style is required.
const s3 = new S3Client({ forcePathStyle: true });
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const FOLDERS = ["colleges", "events", "profiles", "communities"];
const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions reject request bodies over ~4.5 MB

export async function POST(req: NextRequest) {
  const { session, access } = await getAdminUser();
  if (!session?.user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const bucket = process.env.NEON_STORAGE_BUCKET;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!bucket || !endpoint) return NextResponse.json({ error: "Image upload isn't set up on the server." }, { status: 503 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const folder = String(form?.get("folder") ?? "colleges");
  if (!(file instanceof File) || !FOLDERS.includes(folder)) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  if (folder !== "profiles" && folder !== "communities" && (!access || !(can(access.level, "events:write") || can(access.level, "college")))) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }
  const ext = EXT[file.type];
  if (!ext) return NextResponse.json({ error: "Please choose a JPG, PNG or WebP image." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be under 4 MB." }, { status: 400 });

  // A fresh key per upload, so the long cache lifetime below is safe
  const key = `${folder}/${session.user.id}/${randomUUID()}.${ext}`;
  try {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: Buffer.from(await file.arrayBuffer()), ContentType: file.type, CacheControl: "public, max-age=31536000, immutable" }));
  } catch (err) {
    console.error("Image upload failed:", err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ url: `${endpoint}/${bucket}/${key}` });
}
