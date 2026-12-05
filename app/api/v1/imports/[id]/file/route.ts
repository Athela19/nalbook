import { NextResponse } from "next/server";
import { handleApi } from "@/lib/api/handler";
import { requireApiPermission } from "@/lib/auth/api";
import { getImportJobFile } from "@/lib/imports/imports";
import { readImportFile } from "@/lib/storage";

type Params = { params: Promise<{ id: string }> };

function safeFileName(fileName: string) {
  return fileName.replace(/["\\\r\n]/g, "_");
}

export function GET(_request: Request, { params }: Params) {
  return handleApi(async () => {
    const user = await requireApiPermission("import.read");
    const { id } = await params;
    const file = await getImportJobFile(
      {
        userId: user.id,
        organizationId: user.organizationId,
        permissions: user.permissions,
      },
      id,
    );
    const buffer = await readImportFile(file.storageKey);
    const contentType = file.fileName.toLowerCase().endsWith(".csv")
      ? "text/csv; charset=utf-8"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${safeFileName(
          file.fileName,
        )}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
        "Cache-Control": "no-store",
      },
    });
  });
}
