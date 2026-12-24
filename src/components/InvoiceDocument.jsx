import { fmtDate } from "@/lib/format";
import { naira } from "@/lib/format";

export default function InvoiceDocument({ order, settings, payments = [] }) {
  const items = order?.items || [];
  const taxRate = Number(order?.tax_rate) || 0;

  return (
    <div className="print-sheet mx-auto w-full max-w-[820px] bg-white p-6 text-[13px] text-brand-navy sm:p-10">
      <div className="flex items-start justify-between gap-4 border-b-2 border-brand-navy pb-5">
        <div className="flex items-center gap-3">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="Logo" className="h-16 w-16 rounded-full object-cover ring-1 ring-brand-gold/40" />
          ) : null}
          <div>
            <p className="font-heading text-xl font-semibold tracking-tight">{settings?.business_name || "BELOVED CLOTHING"}</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-brand-gold">{settings?.tagline || "Adequate & Affirm"}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-heading text-2xl">INVOICE</p>
          <p className="font-mono text-sm font-semibold">{order?.invoice_number}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Invoice From</p>
          <p className="mt-1 font-semibold">{settings?.business_name}</p>
          <p className="text-muted-foreground">{settings?.address}</p>
          <p className="text-muted-foreground">{settings?.phone}</p>
          <p className="text-muted-foreground">{settings?.email}</p>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Invoice To</p>
          <p className="mt-1 font-semibold">{order?.customer_name}</p>
          <p className="text-muted-foreground">{order?.customer_address || "—"}</p>
          <p className="text-muted-foreground">{order?.customer_phone || "—"}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-brand-soft px-4 py-3 text-center">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Issue date</p>
          <p className="font-semibold">{fmtDate(order?.issue_date)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Trial date</p>
          <p className="font-semibold">{order?.trial_date ? fmtDate(order.trial_date) : "—"}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-brand-navy/60">Delivery date</p>
          <p className="font-semibold">{fmtDate(order?.delivery_date)}</p>
        </div>
      </div>

      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-brand-navy/20 text-[11px] uppercase tracking-wide text-brand-navy/60">
            <th className="py-2">Name</th>
            <th className="py-2 text-center">Qty</th>
            <th className="py-2 text-right">Unit Price</th>
            <th className="py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i} className="border-b border-border/70">
              <td className="py-2.5">
                <p className="font-semibold">{item.name}</p>
                {item.cloth_number ? <p className="text-[11px] text-muted-foreground">Cloth: {item.cloth_number}</p> : null}
              </td>
              <td className="py-2.5 text-center">{item.quantity}</td>
              <td className="py-2.5 text-right num">{naira(item.unit_price)}</td>
              <td className="py-2.5 text-right font-semibold num">{naira((item.quantity || 0) * (item.unit_price || 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex flex-col items-end gap-1">
        <div className="flex w-full max-w-xs justify-between text-sm">
          <span className="text-muted-foreground">Sub Total</span>
          <span className="num font-semibold">{naira(order?.subtotal)}</span>
        </div>
        <div className="flex w-full max-w-xs justify-between text-sm">
          <span className="text-muted-foreground">Tax ({taxRate}%)</span>
          <span className="num font-semibold">{naira((Number(order?.total) || 0) - (Number(order?.subtotal) || 0))}</span>
        </div>
        <div className="flex w-full max-w-xs justify-between border-t border-brand-navy/20 pt-1 text-base">
          <span className="font-semibold">Total</span>
          <span className="num font-bold">{naira(order?.total)}</span>
        </div>
        <div className="flex w-full max-w-xs justify-between text-sm">
          <span className="text-muted-foreground">Advance</span>
          <span className="num font-semibold text-paid">{naira(order?.amount_paid)}</span>
        </div>
        <div className="flex w-full max-w-xs justify-between rounded-lg bg-brand-soft px-3 py-1.5 text-base">
          <span className="font-bold">Due</span>
          <span className="num font-bold text-unpaid">{naira(order?.balance)}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Pay to</p>
          <p className="mt-1 font-semibold">{settings?.bank_name}</p>
          <p className="num">{settings?.account_number}</p>
          <p className="text-muted-foreground">{settings?.account_name}</p>
        </div>
        <div className="rounded-xl border border-border p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Terms &amp; Conditions</p>
          <div className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-muted-foreground">
            {settings?.terms}
          </div>
        </div>
      </div>

      {payments.length ? (
        <div className="mt-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-gold">Payments received</p>
          <div className="mt-1 space-y-1">
            {payments.map((p) => (
              <div key={p.id} className="flex justify-between text-[12px]">
                <span className="text-muted-foreground">
                  {fmtDate(p.paid_date)} · {p.method}
                </span>
                <span className="num font-semibold">{naira(p.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-8 border-t border-border pt-4 text-center font-heading text-base text-brand-navy">
        Thank you — YOU MAKE IT BELOVED!
      </p>
    </div>
  );
}