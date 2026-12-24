import { base44 } from "@/api/base44Client";
import { LOGO_URL } from "@/components/ui-bits";

export const DEFAULT_TERMS = `1. No exchanges or returns of stitched garments will be accepted.
2. 70% of the advance payment will be deposited at the time of placing the order.
3. Full payment will be made at the time of delivery.
4. Orders will be delivered within 7-10 business days.`;

export const DEFAULT_TEMPLATES = {
  invoice_link:
    "Hello {name}, thank you for choosing Beloved Clothing. Here is your invoice {invoice}: {link}",
  order_ready: `Your order is now ready!
You can collect it at your convenience from our shop or send your address for stress-free delivery (waybill charges apply).
Please let us know how you want your order to be delivered. Thank you!
YOU MAKE IT BELOVED!`,
  payment_reminder:
    "Hello {name}, a friendly reminder: your balance of {balance} on invoice {invoice} is still due. You can pay to {bank} — {account}. Thank you!",
  payment_thanks:
    "Thank you {name}! We have received {amount} for invoice {invoice}. YOU MAKE IT BELOVED!",
};

export const DEFAULT_SETTINGS = {
  business_name: "BELOVED CLOTHING",
  tagline: "Adequate & Affirm",
  address: "9 flat Igbo-agboin, Ogbomosho, Oyo State",
  phone: "07066223883",
  email: "infobelovedclothing645@gmail.com",
  logo_url: LOGO_URL,
  bank_name: "Palmpay",
  account_number: "7066223883",
  account_name: "Akinola Taiwo Olanrewaju",
  terms: DEFAULT_TERMS,
  reminder_days: 3,
  message_templates: DEFAULT_TEMPLATES,
  translations: {},
  extra_languages: [],
};

export async function loadSettings() {
  const res = await base44.entities.AppSettings.list("-created_date", 1);
  const rows = Array.isArray(res) ? res : res?.items || [];
  if (!rows.length) return null;
  const row = rows[0];
  return {
    ...DEFAULT_SETTINGS,
    ...row,
    message_templates: { ...DEFAULT_TEMPLATES, ...(row.message_templates || {}) },
  };
}

export async function ensureSettings() {
  const existing = await loadSettings();
  if (existing) return existing;
  const created = await base44.entities.AppSettings.create(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...created };
}