/** A leading =, +, - or @ would run as a formula in a spreadsheet, so it gets a quote in front. */
const cell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const csv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n");

export const download = (body: string, name: string, type = "text/csv") =>
  new Response(`${type === "text/csv" ? "\uFEFF" : ""}${body}`, {
    headers: { "Content-Type": `${type}; charset=utf-8`, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
