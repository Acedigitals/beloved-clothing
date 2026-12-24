import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const itemSchema = z.object({
  outfit_type: z.string().max(120).optional(),
  name: z.string().min(1).max(120),
  quantity: z.number().min(1).max(999),
  unit_price: z.number().min(0),
  cloth_number: z.string().max(80).optional(),
  notes: z.string().max(400).optional(),
  measurement_id: z.string().max(80).optional(),
});

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      customer_id: z.string().min(1).max(80),
      customer_name: z.string().min(1).max(120),
      customer_phone: z.string().max(40).optional(),
      customer_address: z.string().max(300).optional(),
      items: z.array(itemSchema).min(1).max(40),
      issue_date: z.string().max(20),
      trial_date: z.string().max(20).optional(),
      delivery_date: z.string().max(20),
      status: z.string().max(20),
      tax_rate: z.number().min(0).max(100).optional(),
      advance: z.number().min(0).optional(),
      notes: z.string().max(800).optional(),
      language: z.string().max(8).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    const items = data.items.map((i) => ({
      outfit_type: i.outfit_type || "",
      name: i.name,
      quantity: i.quantity,
      unit_price: i.unit_price,
      cloth_number: i.cloth_number || "",
      notes: i.notes || "",
      measurement_id: i.measurement_id || "",
    }));

    const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
    const taxRate = Number(data.tax_rate) || 0;
    const total = Math.round(subtotal * (1 + taxRate / 100));
    const advance = Math.max(0, Math.min(Math.round(Number(data.advance) || 0), total));
    const balance = Math.max(0, total - advance);

    const existing = await base44.entities.Order.filter({}, { sort: "-created_date", limit: 500 });
    const rows = Array.isArray(existing) ? existing : existing?.items || [];
    const highest = rows.reduce((max, o) => {
      const n = parseInt(String(o.invoice_number || "").replace(/\D/g, ""), 10);
      return Number.isFinite(n) ? Math.max(max, n) : max;
    }, 0);

    const order = await base44.entities.Order.create({
      invoice_number: `#${String(highest + 1).padStart(4, "0")}`,
      public_code: crypto.randomUUID(),
      customer_id: data.customer_id,
      customer_name: data.customer_name,
      customer_phone: data.customer_phone || "",
      customer_address: data.customer_address || "",
      items,
      issue_date: data.issue_date,
      trial_date: data.trial_date || "",
      delivery_date: data.delivery_date,
      status: data.status || "Received",
      subtotal,
      tax_rate: taxRate,
      total,
      amount_paid: advance,
      balance,
      payment_status: balance <= 0 ? "Paid" : advance > 0 ? "Part-paid" : "Unpaid",
      notes: data.notes || "",
      language: data.language || "en",
    });

    if (advance > 0) {
      // The advance is already counted in amount_paid, so it is recorded as history only.
      await base44.entities.Payment.create({
        order_id: order.id,
        invoice_number: order.invoice_number,
        customer_id: order.customer_id,
        customer_name: order.customer_name,
        amount: advance,
        paid_date: data.issue_date,
        method: "Cash",
        reference: "",
        note: "Advance payment",
      });
    }

    return order;
  });

export const recordPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      orderId: z.string().min(1).max(80),
      amount: z.number().min(1),
      paidDate: z.string().max(20).optional(),
      method: z.enum(["Cash", "Bank Transfer", "Paystack"]).optional(),
      note: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const client = context.getBase44();
    const value = Math.round(Number(data.amount) || 0);
    if (value <= 0) throw new Error("Amount must be more than zero");

    const order = await client.entities.Order.get(data.orderId);
    const total = Number(order.total) || 0;
    const paid = (Number(order.amount_paid) || 0) + value;
    const balance = Math.max(0, total - paid);
    const payment_status = balance <= 0 ? "Paid" : paid > 0 ? "Part-paid" : "Unpaid";

    await client.entities.Payment.create({
      order_id: order.id,
      invoice_number: order.invoice_number,
      customer_id: order.customer_id,
      customer_name: order.customer_name,
      amount: value,
      paid_date: data.paidDate || new Date().toISOString().slice(0, 10),
      method: data.method || "Cash",
      reference: "",
      note: data.note || "",
    });

    const updated = await client.entities.Order.update(order.id, {
      amount_paid: paid,
      balance,
      payment_status,
    });

    return { order: { ...order, ...updated, amount_paid: paid, balance, payment_status } };
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().max(80).optional(),
      patch: z.record(z.string(), z.any()),
    }),
  )
  .handler(async ({ data, context }) => {
    const base44 = context.getBase44();
    if (data.id) return base44.entities.AppSettings.update(data.id, data.patch);
    return base44.entities.AppSettings.create(data.patch);
  });

export const getPublicInvoice = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().min(6).max(80) }))
  .handler(async ({ data, context }) => {
    const admin = context.getBase44().asServiceRole;
    const orders = await admin.entities.Order.filter({ public_code: data.code }, { limit: 1 });
    const order = (Array.isArray(orders) ? orders : orders?.items || [])[0];
    if (!order) return null;

    const [payments, settingsRows] = await Promise.all([
      admin.entities.Payment.filter({ order_id: order.id }, { sort: "paid_date", limit: 100 }),
      admin.entities.AppSettings.list("-created_date", 1),
    ]);
    const settings = (Array.isArray(settingsRows) ? settingsRows : settingsRows?.items || [])[0] || {};

    return {
      order: {
        id: order.id,
        invoice_number: order.invoice_number,
        customer_name: order.customer_name,
        customer_address: order.customer_address,
        items: order.items || [],
        issue_date: order.issue_date,
        trial_date: order.trial_date,
        delivery_date: order.delivery_date,
        status: order.status,
        subtotal: order.subtotal,
        tax_rate: order.tax_rate,
        total: order.total,
        amount_paid: order.amount_paid,
        balance: order.balance,
        payment_status: order.payment_status,
        notes: order.notes,
        public_code: order.public_code,
      },
      payments: (Array.isArray(payments) ? payments : payments?.items || []).map((p) => ({
        id: p.id,
        amount: p.amount,
        method: p.method,
        paid_date: p.paid_date,
        note: p.note,
      })),
      settings: {
        business_name: settings.business_name || "BELOVED CLOTHING",
        tagline: settings.tagline || "Adequate & Affirm",
        address: settings.address || "",
        phone: settings.phone || "",
        email: settings.email || "",
        logo_url: settings.logo_url || "",
        bank_name: settings.bank_name || "",
        account_number: settings.account_number || "",
        account_name: settings.account_name || "",
        terms: settings.terms || "",
      },
    };
  });