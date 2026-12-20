import ExcelJS from "exceljs";
import { getCurrentUser } from "@/src/server/auth/session";
import { apiError } from "@/src/server/api/response";
import {
  IMPORT_DEFINITIONS,
  isImportJenis,
  labelHeaderImport,
} from "@/src/lib/impor";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jenis: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError("AUTH_SESSION_EXPIRED", 401);
  }
  const { jenis } = await params;
  if (!isImportJenis(jenis)) {
    return apiError("IMPOR_JENIS_NOT_FOUND", 404);
  }
  const definition = IMPORT_DEFINITIONS[jenis];
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Impor");
    sheet.columns = definition.kolom.map((column) => ({
      header: labelHeaderImport(column),
      key: column.key,
      width: 24,
    }));
    sheet.getRow(1).font = { bold: true };
    const buffer = await workbook.xlsx.writeBuffer();
    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="template-${jenis}.xlsx"`,
      },
    });
  } catch {
    return apiError("IMPOR_TEMPLATE_FAILED", 500);
  }
}
