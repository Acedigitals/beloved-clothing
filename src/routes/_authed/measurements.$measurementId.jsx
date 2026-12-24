import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import MeasurementCardDoc from "@/components/MeasurementCardDoc";
import { Loading } from "@/components/ui-bits";
import { useAsync } from "@/lib/db";
import { downloadPdf } from "@/lib/format";
import { loadSettings } from "@/lib/settings";

export const Route = createFileRoute("/_authed/measurements/$measurementId")({
  component: MeasurementPage,
});

function MeasurementPage() {
  const { measurementId } = useParams({ from: "/_authed/measurements/$measurementId" });
  const sheetRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const { data, loading } = useAsync(async () => {
    const [measurement, settings] = await Promise.all([
      base44.entities.Measurement.get(measurementId),
      loadSettings(),
    ]);
    return { measurement, settings };
  }, [measurementId]);

  if (loading) return <Loading label="Loading measurement card…" />;
  if (!data?.measurement) return <p className="py-10 text-center text-sm text-muted-foreground">Measurement not found.</p>;

  const download = async () => {
    setBusy(true);
    try {
      await downloadPdf(sheetRef.current, `${data.measurement.customer_name}-measurements.pdf`);
    } catch (e) {
      toast.error("Could not create the PDF. Try Print instead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <div className="no-print flex flex-wrap items-center gap-2">
        <Link to="/customers" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="ml-auto flex gap-2">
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

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div ref={sheetRef}>
          <MeasurementCardDoc measurement={data.measurement} settings={data.settings} />
        </div>
      </div>
    </div>
  );
}