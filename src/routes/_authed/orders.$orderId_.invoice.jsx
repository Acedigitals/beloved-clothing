import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Copy, Download, ExternalLink, Printer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import InvoiceDocument from "@/components/InvoiceDocument";
import { Loading } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { downloadPdf } from "@/lib/format";
import { loadSettings } from "@/lib/settings";
import { publicInvoiceLink } from "@/lib/whatsapp";

export const Route = createFileRoute("/_authed/orders/$orderId_/invoice")({
  component: InvoicePage,
});

function InvoicePage() {
  const { orderId } = useParams({ from: "/_authed/orders/$orderId_/invoice" });
  const sheetRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const { data, loading } = useAsync(async () => {
    const order = await base44.entities.Order.get(orderId);
    const [payments, settings] = await Promise.all([
      listAll("Payment", { order_id: orderId }, { sort: "paid_date", limit: 100 }),
      loadSettings(),
    ]);
    return { order, payments, settings };
  }, [orderId]);

  if (loading) return <Loading label="Preparing invoice…" />;
  if (!data?.order) return <p className="py-10 text-center text-sm text-muted-foreground">Order not found.</p>;

  const { order, payments, settings } = data;
  const link = publicInvoiceLink(order.public_code);

  const download = async () => {
    setBusy(true);
    try {
      await downloadPdf(sheetRef.current, `${order.invoice_number}-invoice.pdf`);
    } catch (e) {
      toast.error("Could not create the PDF. Try Print instead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link to="/orders/$orderId" params={{ orderId }} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="ml-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-brand-navy"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand-navy px-4 text-sm font-semibold text-white"
          >
            <Download className="h-4 w-4" /> {busy ? "Working…" : "Download PDF"}
          </button>
        </div>
      </div>

      <div className="no-print card-soft flex flex-wrap items-center gap-2 p-3">
        <p className="text-xs font-semibold text-muted-foreground">Customer link</p>
        <code className="min-w-0 flex-1 truncate rounded-lg bg-muted px-2 py-1 text-[11px]">{link}</code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(link);
            toast.success("Link copied");
          }}
          className="inline-flex h-9 items-center gap-1 rounded-lg bg-brand-soft px-3 text-xs font-bold text-brand-navy"
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
        <a
          href={link}
          target="_blank"
          rel="noopener"
          className="inline-flex h-9 items-center gap-1 rounded-lg bg-brand-soft px-3 text-xs font-bold text-brand-navy"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Open
        </a>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div ref={sheetRef}>
          <InvoiceDocument order={order} settings={settings} payments={payments} />
        </div>
      </div>
    </div>
  );
}