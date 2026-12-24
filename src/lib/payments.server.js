// Shared payment recording: used by the manual "Mark as paid" action,
// the Paystack webhook and the post-checkout verification.
export async function recordPaymentForOrder(client, { orderId, amount, method, reference, paidDate, note }) {
  const value = Math.round(Number(amount) || 0);
  if (!orderId) throw new Error("Order is required");
  if (value <= 0) throw new Error("Amount must be more than zero");

  if (reference) {
    const existing = await client.entities.Payment.filter({ reference });
    const rows = Array.isArray(existing) ? existing : existing?.items || [];
    if (rows.length) return { payment: rows[0], order: await client.entities.Order.get(orderId), duplicate: true };
  }

  const order = await client.entities.Order.get(orderId);
  const total = Number(order.total) || 0;
  const alreadyPaid = Number(order.amount_paid) || 0;
  const paid = alreadyPaid + value;
  const balance = Math.max(0, total - paid);
  const payment_status = balance <= 0 ? "Paid" : paid > 0 ? "Part-paid" : "Unpaid";

  const payment = await client.entities.Payment.create({
    order_id: orderId,
    invoice_number: order.invoice_number,
    customer_id: order.customer_id,
    customer_name: order.customer_name,
    amount: value,
    paid_date: paidDate || new Date().toISOString().slice(0, 10),
    method: method || "Cash",
    reference: reference || "",
    note: note || "",
  });

  const updated = await client.entities.Order.update(orderId, {
    amount_paid: paid,
    balance,
    payment_status,
  });

  return { payment, order: { ...order, ...updated, amount_paid: paid, balance, payment_status } };
}

export function paymentStatusFor(total, paid) {
  const t = Number(total) || 0;
  const p = Number(paid) || 0;
  if (p <= 0) return "Unpaid";
  if (p >= t) return "Paid";
  return "Part-paid";
}