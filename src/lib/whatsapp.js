import { naira, fmtDate } from "@/lib/format";

export function normalizePhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  if (digits.length === 10) return `234${digits}`;
  return digits;
}

export function waLink(phone, message) {
  const p = normalizePhone(phone);
  return `https://wa.me/${p}?text=${encodeURIComponent(message || "")}`;
}

export function fillTemplate(template, vars = {}) {
  return String(template || "").replace(/\{(\w+)\}/g, (_, key) => (vars[key] === undefined ? "" : String(vars[key])));
}

export function invoiceVars(order, settings, link) {
  return {
    name: order?.customer_name || "customer",
    invoice: order?.invoice_number || "",
    balance: naira(order?.balance),
    amount: naira(order?.amount_paid),
    total: naira(order?.total),
    delivery: fmtDate(order?.delivery_date),
    link: link || "",
    bank: settings?.bank_name || "",
    account: `${settings?.account_number || ""} (${settings?.account_name || ""})`,
    business: settings?.business_name || "Beloved Clothing",
  };
}

export function buildMessage(kind, order, settings, link) {
  const templates = settings?.message_templates || {};
  const vars = invoiceVars(order, settings, link);
  const fallback = {
    invoice_link: "Hello {name}, here is your invoice {invoice}: {link}",
    order_ready: "Your order is now ready!",
    payment_reminder: "Hello {name}, your balance of {balance} on invoice {invoice} is still due.",
    payment_thanks: "Thank you {name}! We have received {amount} for invoice {invoice}.",
  };
  return fillTemplate(templates[kind] || fallback[kind] || "", vars);
}

export function publicInvoiceLink(code) {
  if (!code) return "";
  if (typeof window === "undefined") return `/i/${code}`;
  return `${window.location.origin}/i/${code}`;
}