import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, Download, FileSpreadsheet, MessageCircle, Plus, Trash2 } from "lucide-react";
import { MoneyBars, SimpleBars, SimpleDonut } from "@/components/AnalysisCharts";
import ExpenseDialog from "@/components/ExpenseDialog";
import { base44 } from "@/api/base44Client";
import { Loading, Money, PageHeader } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { downloadCsv, downloadPdf, fmtDate, daysUntil, todayISO } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { waLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/analysis")({
  component: AnalysisPage,
});

const MODES = ["Today", "This Week", "This Month", "This Year", "Custom"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function rangeFor(mode, customFrom, customTo) {
  const today = new Date(`${todayISO()}T00:00:00`);
  let from = new Date(today);
  let to = new Date(today);
  if (mode === "This Week") {
    const offset = (today.getDay() + 6) % 7;
    from.setDate(today.getDate() - offset);
  } else if (mode === "This Month") {
    from = new Date(today.getFullYear(), today.getMonth(), 1);
  } else if (mode === "This Year") {
    from = new Date(today.getFullYear(), 0, 1);
  } else if (mode === "Custom") {
    from = new Date(`${customFrom}T00:00:00`);
    to = new Date(`${customTo}T00:00:00`);
  }
  return { from: isoLocal(from), to: isoLocal(to) };
}

const inRange = (date, from, to) => !!date && date >= from && date <= to;

function bucketize(from, to) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const days = Math.round((end - start) / 86400000) + 1;
  const weekly = days <= 62;
  const buckets = [];
  if (weekly) {
    const cursor = new Date(start);
    while (cursor <= end) {
      const bucketEnd = new Date(cursor);
      bucketEnd.setDate(cursor.getDate() + 6);
      buckets.push({ label: `${cursor.getDate()} ${MONTHS[cursor.getMonth()]}`, from: isoLocal(cursor), to: isoLocal(bucketEnd > end ? end : bucketEnd) });
      cursor.setDate(cursor.getDate() + 7);
    }
  } else {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
      buckets.push({ label: `${MONTHS[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(2)}`, from: isoLocal(cursor), to: isoLocal(monthEnd) });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  }
  return buckets;
}

function StatCard({ label, value, tone, note }) {
  const tones = {
    green: "text-paid",
    red: "text-unpaid",
    navy: "text-brand-navy",
    gold: "text-brand-gold",
  };
  return (
    <div className="card-soft p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={cn("mt-2 font-heading text-[22px] leading-none", tones[tone])}>{value}</p>
      {note ? <p className="mt-1.5 text-[11px] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function Panel({ title, children, subtitle }) {
  return (
    <section className="card-soft p-4">
      <h3 className="font-heading text-base text-brand-navy">{title}</h3>
      {subtitle ? <p className="mb-2 text-xs text-muted-foreground">{subtitle}</p> : <div className="mb-2" />}
      {children}
    </section>
  );
}

function AnalysisPage() {
  const [mode, setMode] = useState("This Month");
  const [customFrom, setCustomFrom] = useState(todayISO());
  const [customTo, setCustomTo] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const reportRef = useRef(null);

  const { data, loading, reload } = useAsync(async () => {
    const [orders, payments, expenses, settings] = await Promise.all([
      listAll("Order", {}, { limit: 500 }),
      listAll("Payment", {}, { sort: "-paid_date", limit: 1000 }),
      listAll("Expense", {}, { sort: "-spent_date", limit: 500 }),
      loadSettings(),
    ]);
    return { orders, payments, expenses, settings };
  }, []);

  const report = useMemo(() => {
    const orders = data?.orders || [];
    const payments = data?.payments || [];
    const expenses = data?.expenses || [];
    const { from, to } = rangeFor(mode, customFrom, customTo);
    const spanDays = Math.max(1, Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000) + 1);
    const prevTo = new Date(new Date(`${from}T00:00:00`).getTime() - 86400000);
    const prevFrom = new Date(prevTo.getTime() - (spanDays - 1) * 86400000);
    const prevFromISO = isoLocal(prevFrom);
    const prevToISO = isoLocal(prevTo);

    const inOrders = orders.filter((o) => inRange(o.issue_date, from, to));
    const inPayments = payments.filter((p) => inRange(p.paid_date, from, to));
    const inExpenses = expenses.filter((e) => inRange(e.spent_date, from, to));

    const received = inPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const spent = inExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const profit = received - spent;
    const prevReceived = payments
      .filter((p) => inRange(p.paid_date, prevFromISO, prevToISO))
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const expected = inOrders.reduce((s, o) => s + (Number(o.balance) || 0), 0);
    const sales = inOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const overdueAmount = orders
      .filter((o) => (Number(o.balance) || 0) > 0 && o.delivery_date && o.delivery_date < todayISO())
      .reduce((s, o) => s + (Number(o.balance) || 0), 0);

    const change = prevReceived > 0 ? Math.round(((received - prevReceived) / prevReceived) * 100) : received > 0 ? 100 : 0;

    const buckets = bucketize(from, to).map((b) => ({
      label: b.label,
      received: payments.filter((p) => inRange(p.paid_date, b.from, b.to)).reduce((s, p) => s + (Number(p.amount) || 0), 0),
      expected: orders.filter((o) => inRange(o.issue_date, b.from, b.to)).reduce((s, o) => s + (Number(o.total) || 0), 0),
    }));

    const byMethod = ["Paystack", "Bank Transfer", "Cash"].map((m) => ({
      name: m,
      value: inPayments.filter((p) => p.method === m).reduce((s, p) => s + (Number(p.amount) || 0), 0),
    }));

    const byStatus = ["Paid", "Part-paid", "Unpaid"].map((s) => ({
      name: s,
      value: inOrders.filter((o) => o.payment_status === s).reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    }));

    const outfitMap = {};
    inOrders.forEach((o) =>
      (o.items || []).forEach((i) => {
        const key = i.name || "Other";
        outfitMap[key] = outfitMap[key] || { name: key, count: 0, revenue: 0 };
        outfitMap[key].count += Number(i.quantity) || 0;
        outfitMap[key].revenue += (Number(i.quantity) || 0) * (Number(i.unit_price) || 0);
      }),
    );
    const bestOutfits = Object.values(outfitMap).sort((a, b) => b.count - a.count).slice(0, 6);
    const outfitChart = bestOutfits.map((o) => ({ name: o.name, value: o.count }));

    const orderStatusChart = ["Received", "Cutting", "Sewing", "Trial", "Ready", "Delivered"].map((s) => ({
      name: s,
      value: inOrders.filter((o) => o.status === s).length,
    }));

    const debtors = {};
    orders
      .filter((o) => (Number(o.balance) || 0) > 0)
      .forEach((o) => {
        const key = o.customer_id || o.customer_name;
        debtors[key] = debtors[key] || { name: o.customer_name, phone: o.customer_phone, owed: 0, daysLate: 0 };
        debtors[key].owed += Number(o.balance) || 0;
        const late = o.delivery_date ? -(daysUntil(o.delivery_date) || 0) : 0;
        debtors[key].daysLate = Math.max(debtors[key].daysLate, late);
      });
    const whoOwes = Object.values(debtors).sort((a, b) => b.owed - a.owed);

    const customerMap = {};
    orders.forEach((o) => {
      const key = o.customer_id || o.customer_name;
      customerMap[key] = customerMap[key] || { name: o.customer_name, total: 0, orders: 0 };
      customerMap[key].total += Number(o.total) || 0;
      customerMap[key].orders += 1;
    });
    const topCustomers = Object.values(customerMap).sort((a, b) => b.total - a.total).slice(0, 5);

    return {
      from,
      to,
      received,
      spent,
      profit,
      expenses: inExpenses,
      change,
      expected,
      sales,
      overdueAmount,
      buckets,
      byMethod,
      byStatus,
      bestOutfits,
      outfitChart,
      orderStatusChart,
      whoOwes,
      topCustomers,
      recent: [...payments].sort((a, b) => String(b.paid_date).localeCompare(String(a.paid_date))).slice(0, 6),
    };
  }, [data, mode, customFrom, customTo]);

  if (loading) return <Loading label="Working out your numbers…" />;

  const exportCsv = () => {
    const rows = [
      ["Beloved Clothing — report", `${report.from} to ${report.to}`],
      [],
      ["Money received", report.received],
      ["Money spent", report.spent],
      ["Profit", report.profit],
      ["Money still expected", report.expected],
      ["Total sales", report.sales],
      ["Overdue payments", report.overdueAmount],
      [],
      ["Who owes me", "Amount", "Days late"],
      ...report.whoOwes.map((d) => [d.name, d.owed, d.daysLate]),
      [],
      ["Top customers", "Total spent", "Orders"],
      ...report.topCustomers.map((c) => [c.name, c.total, c.orders]),
    ];
    downloadCsv(rows, `beloved-report-${report.from}.csv`);
    toast.success("CSV downloaded");
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPdf(reportRef.current, `beloved-report-${report.from}.pdf`);
    } catch (e) {
      toast.error("Could not create the PDF. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const removeExpense = async (expense) => {
    try {
      await base44.entities.Expense.delete(expense.id);
      toast.success("Expense removed");
      reload();
    } catch (e) {
      toast.error("Could not remove the expense.");
    }
  };

  return (
    <div>
      <PageHeader title="Analysis" subtitle="How the business is doing, in plain words" />

      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-semibold",
              mode === m ? "border-brand-navy bg-brand-navy text-white" : "border-border bg-white text-brand-navy",
            )}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === "Custom" ? (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-11 rounded-xl border border-input px-3 text-sm" />
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-11 rounded-xl border border-input px-3 text-sm" />
        </div>
      ) : null}

      <div ref={reportRef} className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Showing {fmtDate(report.from)} → {fmtDate(report.to)}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Money received" value={<Money value={report.received} />} tone="green" />
          <StatCard label="Money still expected" value={<Money value={report.expected} />} tone="gold" />
          <StatCard label="Total sales" value={<Money value={report.sales} />} tone="navy" />
          <StatCard label="Overdue payments" value={<Money value={report.overdueAmount} />} tone="red" />
          <StatCard label="Money spent" value={<Money value={report.spent} />} tone="red" note="Expenses you recorded" />
          <StatCard
            label={report.profit >= 0 ? "Profit" : "Loss"}
            value={<Money value={Math.abs(report.profit)} />}
            tone={report.profit >= 0 ? "green" : "red"}
            note="Money received minus money spent"
          />
        </div>

        <div className="card-soft flex items-center gap-2 p-4">
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", report.change >= 0 ? "bg-emerald-50 text-paid" : "bg-red-50 text-unpaid")}>
            {report.change >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
          </span>
          <p className="text-sm text-brand-navy">
            <span className="font-bold">{report.change >= 0 ? "Up" : "Down"} {Math.abs(report.change)}%</span> in money received
            compared to the period before.
          </p>
        </div>

        <Panel title="Money received vs money expected" subtitle="Green is money in, gold is what was invoiced">
          <MoneyBars data={report.buckets} />
        </Panel>

        <Panel title="Money spent" subtitle="Record fabric, thread, transport and any other cost">
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-navy px-4 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add expense
            </button>
          </div>
          <div className="space-y-1.5">
            {report.expenses.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No expenses recorded for this period.</p>
            ) : (
              report.expenses.map((e) => (
                <div key={e.id} className="flex items-center gap-2 rounded-xl border border-border/70 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExpense(e);
                      setExpenseOpen(true);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold text-brand-navy">{e.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.category} · {fmtDate(e.spent_date)}
                    </p>
                  </button>
                  <Money value={e.amount} className="text-sm font-semibold text-unpaid" />
                  <button
                    type="button"
                    onClick={() => removeExpense(e)}
                    aria-label="Delete expense"
                    className="shrink-0 rounded-full p-2 text-muted-foreground hover:bg-muted"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
            {report.expenses.length > 0 ? (
              <div className="flex justify-between border-t border-border/70 pt-2 text-sm font-semibold text-brand-navy">
                <span>Total spent</span>
                <Money value={report.spent} />
              </div>
            ) : null}
          </div>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title="How customers paid">
            <SimpleDonut data={report.byMethod} colors={["#1f8a5f", "#12355b", "#c9a227"]} />
          </Panel>
          <Panel title="Invoice status">
            <SimpleDonut data={report.byStatus} colors={["#1f8a5f", "#e08a1e", "#d13b3b"]} />
          </Panel>
        </div>

        <Panel title="Best-selling outfits" subtitle="By number of pieces ordered">
          <SimpleBars data={report.outfitChart} money={false} color="#c9a227" />
          <div className="mt-2 space-y-1">
            {report.bestOutfits.map((o) => (
              <div key={o.name} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{o.name}</span>
                <span className="font-semibold text-brand-navy">
                  {o.count} pcs · <Money value={o.revenue} />
                </span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Orders by status">
          <SimpleBars data={report.orderStatusChart} money={false} color="#12355b" />
        </Panel>

        <Panel title="Who owes me" subtitle="Sorted by the largest amount">
          <div className="space-y-2">
            {report.whoOwes.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Everybody has paid. Well done!</p>
            ) : (
              report.whoOwes.map((d) => (
                <div key={d.name} className="flex items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-navy">{d.name}</p>
                    <p className="text-xs text-muted-foreground">
                      <Money value={d.owed} /> owed {d.daysLate > 0 ? `· ${d.daysLate} day${d.daysLate === 1 ? "" : "s"} late` : ""}
                    </p>
                  </div>
                  <a
                    href={waLink(
                      d.phone,
                      `Hello ${d.name}, a friendly reminder from Beloved Clothing: your balance of ₦${Math.round(d.owed).toLocaleString("en-NG")} is still due. Thank you!`,
                    )}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#25D366] px-3 text-xs font-bold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Remind
                  </a>
                </div>
              ))
            )}
          </div>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title="Recent payments">
            <div className="space-y-1.5">
              {report.recent.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No payments yet.</p>
              ) : (
                report.recent.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs">
                    <span className="text-muted-foreground">
                      {p.customer_name} · {p.method} · {fmtDate(p.paid_date)}
                    </span>
                    <Money value={p.amount} className="font-semibold text-brand-navy" />
                  </div>
                ))
              )}
            </div>
          </Panel>
          <Panel title="Top customers">
            <div className="space-y-1.5">
              {report.topCustomers.map((c, i) => (
                <div key={c.name} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">
                    {i + 1}. {c.name}
                  </span>
                  <Money value={c.total} className="font-semibold text-brand-navy" />
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={exportPdf}
          disabled={busy}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-semibold text-white"
        >
          <Download className="h-4 w-4" /> {busy ? "Working…" : "Download Report (PDF)"}
        </button>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-brand-navy"
        >
          <FileSpreadsheet className="h-4 w-4" /> Excel / CSV
        </button>
      </div>

      <ExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} expense={editingExpense} onSaved={reload} />
    </div>
  );
}