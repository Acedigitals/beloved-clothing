import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  CalendarClock,
  FileText,
  Phone,
  Ruler,
  Trash2,
  Wallet,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import PaymentDialog from "@/components/PaymentDialog";
import WhatsAppMenu from "@/components/WhatsAppMenu";
import { Loading, Money, PayBadge, StatusBadge } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { fmtDate, isOverdue } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/orders/$orderId")({
  component: OrderDetail,
});

const FLOW = ["Received", "Cutting", "Sewing", "Trial", "Ready", "Delivered"];

function OrderDetail() {
  const { orderId } = useParams({ from: "/_authed/orders/$orderId" });
  const navigate = useNavigate();
  const [payOpen, setPayOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, loading, reload } = useAsync(async () => {
    const order = await base44.entities.Order.get(orderId);
    const [payments, settings, measurements] = await Promise.all([
      listAll("Payment", { order_id: orderId }, { sort: "paid_date", limit: 100 }),
      loadSettings(),
      listAll("Measurement", { customer_id: order.customer_id }, { limit: 50 }),
    ]);
    return { order, payments, settings, measurements };
  }, [orderId]);

  if (loading) return <Loading label="Loading order…" />;
  if (!data?.order) return <p className="py-10 text-center text-sm text-muted-foreground">Order not found.</p>;

  const { order, payments, settings, measurements } = data;
  const late = isOverdue(order);

  const setStatus = async (status) => {
    try {
      await base44.entities.Order.update(order.id, { status });
      toast.success(`Status changed to ${status}`);
      reload();
    } catch (e) {
      toast.error("Could not change the status");
    }
  };

  const remove = async () => {
    try {
      await base44.entities.Order.delete(order.id);
      toast.success("Order deleted");
      navigate({ to: "/orders" });
    } catch (e) {
      toast.error("Could not delete the order");
    }
  };

  const linkedMeasurement = (itemId) => measurements.find((m) => m.id === itemId);

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-gold">{order.invoice_number}</p>
          <h1 className="font-heading text-2xl text-brand-navy">{order.customer_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge value={order.status} />
            <PayBadge value={order.payment_status} />
            {late ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-unpaid">
                <CalendarClock className="h-3.5 w-3.5" /> Overdue
              </span>
            ) : null}
          </div>
        </div>
        <button type="button" onClick={() => setConfirmDelete(true)} className="rounded-xl border border-border p-2.5 text-unpaid">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="card-soft p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Production stage</p>
        <div className="flex items-center gap-1">
          {FLOW.map((s, i) => {
            const active = FLOW.indexOf(order.status) >= i;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className={cn("h-1.5 w-full rounded-full", active ? "bg-brand-gold" : "bg-border")} />
                <span className={cn("text-[10px] font-semibold", active ? "text-brand-navy" : "text-muted-foreground")}>{s}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card-soft p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
          <Money value={order.total} className="font-heading text-xl text-brand-navy" />
        </div>
        <div className="card-soft p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Balance due</p>
          <Money value={order.balance} className={cn("font-heading text-xl", order.balance > 0 ? "text-unpaid" : "text-paid")} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setPayOpen(true)} className="min-h-11 flex-1 bg-brand-navy text-sm font-semibold text-white hover:bg-brand-navy/90">
          <Wallet className="mr-2 h-4 w-4" /> Mark as paid
        </Button>
        <WhatsAppMenu order={order} settings={settings} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          to="/orders/$orderId/invoice"
          params={{ orderId: order.id }}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-brand-navy"
        >
          <FileText className="h-4 w-4" /> Invoice
        </Link>
        <a
          href={`tel:${order.customer_phone || ""}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-brand-navy"
        >
          <Phone className="h-4 w-4" /> Call
        </a>
      </div>

      <div className="card-soft p-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Items</p>
        <div className="space-y-3">
          {(order.items || []).map((item, i) => {
            const measurement = linkedMeasurement(item.measurement_id);
            return (
              <div key={i} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-semibold text-brand-navy">
                    {item.name} <span className="text-muted-foreground">×{item.quantity}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.cloth_number ? `Cloth ${item.cloth_number}` : ""} {item.notes ? `· ${item.notes}` : ""}
                  </p>
                  {measurement ? (
                    <Link
                      to="/measurements/$measurementId"
                      params={{ measurementId: measurement.id }}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-gold"
                    >
                      <Ruler className="h-3.5 w-3.5" /> Measurement card
                    </Link>
                  ) : null}
                </div>
                <Money value={(item.quantity || 0) * (item.unit_price || 0)} className="shrink-0 text-sm font-semibold" />
              </div>
            );
          })}
        </div>
        <div className="mt-3 space-y-1 border-t border-border/60 pt-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Sub total</span>
            <Money value={order.subtotal} className="font-semibold" />
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Advance paid</span>
            <Money value={order.amount_paid} className="font-semibold text-paid" />
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Due</span>
            <Money value={order.balance} className="font-bold text-unpaid" />
          </div>
        </div>
      </div>

      <div className="card-soft p-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Dates</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">Issue</p>
            <p className="text-sm font-semibold">{fmtDate(order.issue_date)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">Trial</p>
            <p className="text-sm font-semibold">{order.trial_date ? fmtDate(order.trial_date) : "—"}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-muted-foreground">Delivery</p>
            <p className={cn("text-sm font-semibold", late && "text-unpaid")}>{fmtDate(order.delivery_date)}</p>
          </div>
        </div>
      </div>

      <div className="card-soft p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Payment history</p>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payment recorded yet.</p>
        ) : (
          <ol className="space-y-3">
            {payments.map((p) => (
              <li key={p.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-paid" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-brand-navy">{p.method}</p>
                    <Money value={p.amount} className="text-sm font-bold text-paid" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {fmtDate(p.paid_date)} {p.note ? `· ${p.note}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <PaymentDialog open={payOpen} onOpenChange={setPayOpen} order={order} onSaved={reload} />

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {order.invoice_number} for {order.customer_name} will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-unpaid text-white hover:bg-unpaid/90">
              Delete order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}