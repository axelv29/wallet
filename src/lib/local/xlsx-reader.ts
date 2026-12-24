export async function readSpreadsheetRows(file: File): Promise<string[][]> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
    dateNF: "yyyy-mm-dd",
  });
  return rawRows.map((row) =>
    row.map((cell) => {
      if (cell === null || cell === undefined) return "";
      if (cell instanceof Date) return cell.toISOString().slice(0, 10);
      return String(cell).trim();
    })
  );
}

export async function readStatementRows(file: File): Promise<{
  rows: string[][];
  isSpreadsheet: boolean;
}> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls") || name.endsWith(".xlsx")) {
    return { rows: await readSpreadsheetRows(file), isSpreadsheet: true };
  }
  const text = await file.text();
  const separator = name.endsWith(".tsv") ? "\t" : undefined;
  const { parseCsv } = await import("./import-statement");
  return { rows: parseCsv(text, separator), isSpreadsheet: false };
}
