import { NextResponse, type NextRequest } from "next/server";
import { uploadFileToDrive } from "@/lib/drive-server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 400 });
    }
    const uploaded = await uploadFileToDrive(file);
    return NextResponse.json(uploaded);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message || "Gagal mengunggah ke Google Drive." },
      { status: 500 },
    );
  }
}
