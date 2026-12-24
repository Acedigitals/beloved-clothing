import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Pencil, Phone, Plus, Ruler, Scissors, Wallet, MessageCircle } from "lucide-react";
import CustomerDialog from "@/components/CustomerDialog";
import MeasurementForm from "@/components/MeasurementForm";
import OrderCard from "@/components/OrderCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loading, Money, PayBadge, StatusBadge } from "@/components/ui-bits";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listAll, useAsync } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/_authed/customers/$customerId")({
  component: CustomerProfile,
});

function CustomerProfile() {
  const { customerId } = useParams({ from: "/_authed/customers/$customerId" });
  const [editOpen, setEditOpen] = useState(false);
  const [measureOpen, setMeasureOpen] = useState(false);

  const { data, loading, reload } = useAsync(async () => {
    const customer = await base44.entities.Customer.get(customerId);
    const [orders, payments, measurements] = await Promise.all([
      listAll("Order", { customer_id: customerId }, { limit: 200 }),
      listAll("Payment", { customer_id: customerId }, { sort: "-paid_date", limit: 200 }),
      listAll("Measurement", { customer_id: customerId }, { limit: 100 }),
    ]);
    return { customer, orders, payments, measurements };
  }, [customerId]);

  if (loading) return <Loading label="Loading customer…" />;
  if (!data?.customer) return <p className="py-10 text-center text-sm text-muted-foreground">Customer not found.</p>;

  const { customer, orders, payments, measurements } = data;
  const owed = orders.reduce((s, o) => s + (Number(o.balance) || 0), 0);

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl text-brand-navy">{customer.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {customer.phone || "No phone"} · {customer.gender}
          </p>
          {customer.address ? <p className="text-sm text-muted-foreground">{customer.address}</p> : null}
        </div>
        <button type="button" onClick={() => setEditOpen(true)} className="rounded-xl border border-border p-2.5 text-brand-navy">
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      <div className="card-soft flex items-center justify-between p-4">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total owed</p>
          <Money value={owed} className={`font-heading text-2xl ${owed > 0 ? "text-unpaid" : "text-paid"}`} />
        </div>
        <div className="text-right">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Orders</p>
          <p className="font-heading text-2xl text-brand-navy">{orders.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <a
          href={`tel:${customer.phone || ""}`}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-white text-sm font-semibold text-brand-navy"
        >
          <Phone className="h-4 w-4" /> Call
        </a>
        <a
          href={waLink(customer.phone, `Hello ${customer.name}, `)}
          target="_blank"
          rel="noopener"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#25D366] text-sm font-semibold text-white"
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
        <Link
          to="/orders/new"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-gold text-sm font-bold text-brand-navy"
        >
          <Plus className="h-4 w-4" /> Order
        </Link>
      </div>

      <Tabs defaultValue="measurements">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="measurements">Measurements</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="measurements" className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => setMeasureOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-gold bg-brand-soft py-3 text-sm font-bold text-brand-navy"
          >
            <Ruler className="h-4 w-4" /> Add measurements
          </button>
          {measurements.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No measurements saved yet.</p>
          ) : (
            measurements.map((m) => (
              <Link
                key={m.id}
                to="/measurements/$measurementId"
                params={{ measurementId: m.id }}
                className="card-soft block p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-brand-navy">{m.template_name}</p>
                  <Ruler className="h-4 w-4 text-brand-gold" />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {m.outfit_name} · {m.quantity} piece{m.quantity === 1 ? "" : "s"} · {fmtDate(m.taken_on)}
                </p>
              </Link>
            ))
          )}
        </TabsContent>

        <TabsContent value="orders" className="mt-3 space-y-3">
          {orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No orders yet for this customer.</p>
          ) : (
            orders.map((o) => (
              <OrderCard
                key={o.id}
                order={o}
                onStatusChange={async (order, status) => {
                  await base44.entities.Order.update(order.id, { status });
                  toast.success("Status updated");
                  reload();
                }}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="payments" className="mt-3">
          <div className="card-soft divide-y divide-border/60">
            {payments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-brand-navy">{p.invoice_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.method} · {fmtDate(p.paid_date)}
                    </p>
                  </div>
                  <Money value={p.amount} className="text-sm font-bold text-paid" />
                </div>
              ))
            )}
          </div>
          {orders.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {orders.slice(0, 3).map((o) => (
                <span key={o.id} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs">
                  {o.invoice_number} <StatusBadge value={o.status} /> <PayBadge value={o.payment_status} />
                </span>
              ))}
            </div>
          ) : null}
        </TabsContent>
      </Tabs>

      <CustomerDialog open={editOpen} onOpenChange={setEditOpen} customer={customer} onSaved={reload} />

      <Dialog open={measureOpen} onOpenChange={setMeasureOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl text-brand-navy">New measurement</DialogTitle>
          </DialogHeader>
          <MeasurementForm
            customer={customer}
            onSaved={() => {
              reload();
              setMeasureOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <p className="flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
        <Wallet className="h-3.5 w-3.5" /> Payments are saved permanently
        <Scissors className="ml-2 h-3.5 w-3.5" />
      </p>
    </div>
  );
}