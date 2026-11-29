import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Squad } from "@/models";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return new Response("Not found", { status: 404 });
  await connectDB();
  const s = await Squad.findById(id, { logo: 1 }).lean();
  if (!s?.logo?.data) return new Response("Not found", { status: 404 });
  const data = s.logo.data as unknown as { buffer: ArrayBuffer } | Buffer;
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from((data as { buffer: ArrayBuffer }).buffer);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": s.logo.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
