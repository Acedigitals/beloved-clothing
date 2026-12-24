export const naira = (n) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(String(iso).length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function fmtDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(String(iso).length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(iso) {
  if (!iso) return null;
  const target = new Date(`${String(iso).slice(0, 10)}T00:00:00`).getTime();
  const today = new Date(`${todayISO()}T00:00:00`).getTime();
  return Math.round((target - today) / 86400000);
}

export const paymentStatusFor = (total, paid) => {
  const t = Number(total) || 0;
  const p = Number(paid) || 0;
  if (p <= 0) return "Unpaid";
  if (p >= t) return "Paid";
  return "Part-paid";
};

export const isOverdue = (order) =>
  !!order?.balance && order.balance > 0 && !!order.delivery_date && order.delivery_date < todayISO();

export const isDueToday = (order) => !!order?.delivery_date && order.delivery_date === todayISO();

export function downloadCsv(rows, filename = "report.csv") {
  const body = rows
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadPdf(element, filename = "document.pdf") {
  if (!element) return;
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgH = (canvas.height * pageW) / canvas.width;
  const img = canvas.toDataURL("image/jpeg", 0.92);
  let remaining = imgH;
  let offset = 0;
  pdf.addImage(img, "JPEG", 0, 0, pageW, imgH);
  remaining -= pageH;
  while (remaining > 0) {
    offset += pageH;
    pdf.addPage();
    pdf.addImage(img, "JPEG", 0, -offset, pageW, imgH);
    remaining -= pageH;
  }
  pdf.save(filename);
}