// Browser -> our /api/upload -> Neon Object Storage. Returns the image's public URL. Client-side only.
export async function uploadImage(file: File, folder: "events" | "colleges" | "profiles" | "communities"): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Please choose a JPG, PNG or WebP image.");
  if (file.size > 4 * 1024 * 1024) throw new Error("Image must be under 4 MB.");
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Upload failed. Please try again.");
  return data.url as string;
}
