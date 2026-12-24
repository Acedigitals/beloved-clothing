import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const EMPTY = { name: "", phone: "", address: "", gender: "Male", notes: "", language: "en" };
const GENDERS = ["Male", "Female", "Child"];

export default function CustomerDialog({ open, onOpenChange, customer, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(customer ? { ...EMPTY, ...customer } : EMPTY);
  }, [open, customer]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Please enter the customer's name");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone || "",
        address: form.address || "",
        gender: form.gender || "Male",
        notes: form.notes || "",
        language: form.language || "en",
      };
      const saved = customer?.id
        ? await base44.entities.Customer.update(customer.id, payload)
        : await base44.entities.Customer.create(payload);
      toast.success("Customer saved");
      onSaved?.(saved);
      onOpenChange(false);
    } catch (e) {
      toast.error("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pointer-events-auto max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl text-brand-navy">
            {customer?.id ? "Edit customer" : "New customer"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div>
            <Label className="text-sm font-semibold">Full name</Label>
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Bisi Adeyemi"
              className="mt-1.5 h-12 text-base"
            />
          </div>
          <div>
            <Label className="text-sm font-semibold">Phone / WhatsApp</Label>
            <Input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="080…"
              inputMode="tel"
              className="mt-1.5 h-12 text-base"
            />
          </div>
          <div>
            <Label className="text-sm font-semibold">Address</Label>
            <Input
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder="Where they live"
              className="mt-1.5 h-12 text-base"
            />
          </div>
          <div>
            <Label className="text-sm font-semibold">Type</Label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {GENDERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => set("gender", g)}
                  className={cn(
                    "min-h-12 rounded-xl border text-sm font-semibold transition-colors",
                    form.gender === g
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-border bg-white text-brand-navy",
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-sm font-semibold">Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Preferred style, fabric, anything to remember"
              className="mt-1.5 min-h-20 text-base"
            />
          </div>
          <Button
            onClick={save}
            disabled={saving}
            className="h-13 w-full min-h-12 bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? "Saving…" : "Save customer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}