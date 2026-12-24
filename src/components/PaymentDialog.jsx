import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Money } from "@/components/ui-bits";
import { recordPayment } from "@/lib/server-fns";
import { todayISO, naira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const METHODS = ["Cash", "Bank Transfer", "Paystack"];

export default function PaymentDialog({ open, onOpenChange, order, onSaved }) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState("Cash");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAmount(String(order?.balance || ""));
      setDate(todayISO());
      setMethod("Cash");
      setNote("");
    }
  }, [open, order]);

  const save = async () => {
    const value = Number(amount);
    if (!value || value <= 0) {
      toast.error("Enter the amount received");
      return;
    }
    setSaving(true);
    try {
      await recordPayment({ data: { orderId: order.id, amount: value, paidDate: date, method, note } });
      toast.success(`${naira(value)} recorded — thank you!`);
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      console.error("recordPayment failed", e);
      toast.error("Could not record the payment. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pointer-events-auto max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl text-brand-navy">Record a payment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="rounded-xl bg-brand-soft px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-navy/60">Balance due</p>
            <Money value={order?.balance} className="font-heading text-2xl text-brand-navy" />
          </div>
          <div>
            <Label className="text-sm font-semibold">Amount received (₦)</Label>
            <Input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputMode="numeric"
              className="mt-1.5 h-12 text-lg font-semibold"
            />
          </div>
          <div>
            <Label className="text-sm font-semibold">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5 h-12 text-base" />
          </div>
          <div>
            <Label className="text-sm font-semibold">How did they pay?</Label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={cn(
                    "min-h-12 rounded-xl border px-1 text-xs font-semibold transition-colors",
                    method === m ? "border-brand-navy bg-brand-navy text-white" : "border-border bg-white text-brand-navy",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-sm font-semibold">Note (optional)</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. balance on delivery"
              className="mt-1.5 h-12 text-base"
            />
          </div>
          <Button
            onClick={save}
            disabled={saving}
            className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? "Saving…" : "Save payment"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}