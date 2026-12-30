import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const result = await query(
    `SELECT id, shop, mobile AS user, stars, comment,
            to_char(created_at, 'YYYY-MM-DD') AS date, media_url
     FROM reviews ORDER BY id DESC`,
  );
  return NextResponse.json(result.rows);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ detail: "Please sign in first." }, { status: 401 });

  const form = await request.formData();
  const shop = String(form.get("shop") ?? "").trim();
  const comment = String(form.get("comment") ?? "").trim();
  const stars = Number(form.get("stars"));
  if (!shop || !Number.isInteger(stars) || stars < 1 || stars > 5 || comment.length > 2000) {
    return NextResponse.json({ detail: "Enter a shop, 1–5 star rating, and a short review." }, { status: 400 });
  }

  const media = form.get("media");
  let mediaUrl: string | null = null;
  if (media instanceof File && media.size > 0) {
    const allowedTypes = ["image/jpeg", "image/png", "video/mp4"];
    if (!allowedTypes.includes(media.type) || media.size > 4 * 1024 * 1024) {
      return NextResponse.json({ detail: "Upload a JPG, PNG, or MP4 up to 4 MB." }, { status: 400 });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ detail: "Vercel Blob storage is not configured." }, { status: 503 });
    }
    const blob = await put(`reviews/${crypto.randomUUID()}-${media.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`, media, {
      access: "public",
      addRandomSuffix: true,
    });
    mediaUrl = blob.url;
  }

  await query(
    "INSERT INTO reviews (shop, mobile, stars, comment, media_url) VALUES ($1, $2, $3, $4, $5)",
    [shop, session.mobile, stars, comment, mediaUrl],
  );
  return NextResponse.json({ message: "Review added." });
}
