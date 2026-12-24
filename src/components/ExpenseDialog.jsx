import { useEffect, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { todayISO } from "@/lib/format";

const CATEGORIES = ["Fabric", "Thread & Trim", "Tailor / Staff", "Transport", "Rent", "Utilities", "Other"];

const emptyForm = () => ({ title: "", category: "Fabric", amount: "", spent_date: todayISO(), note: "" });

export default function ExpenseDialog({ open, onOpenChange, expense, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      expense
        ? {
            title: expense.title || "",
            category: expense.category || "Fabric",
            amount: expense.amount ?? "",
            spent_date: expense.spent_date || todayISO(),
            note: expense.note || "",
          }
        : emptyForm(),
    );
  }, [open, expense]);

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("What did you spend on?");
      return;
    }
    const amount = Math.round(Number(form.amount) || 0);
    if (amount <= 0) {
      toast.error("Enter the amount you spent");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        amount,
        spent_date: form.spent_date || todayISO(),
        note: form.note.trim(),
      };
      if (expense?.id) await base44.entities.Expense.update(expense.id, payload);
      else await base44.entities.Expense.create(payload);
      toast.success(expense?.id ? "Expense updated" : "Expense saved");
      onOpenChange(false);
      onSaved?.();
    } catch (e) {
      toast.error("Could not save the expense. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="pointer-events-auto max-h-[92vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg text-brand-navy">
            {expense?.id ? "Edit expense" : "Add expense"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="expense-title">What did you spend on?</Label>
            <Input
              id="expense-title"
              value={form.title}
              onChange={set("title")}
              placeholder="Fabric for Mr Bola's agbada"
              className="mt-1.5 h-12 text-base"
            />
          </div>

          <div>
            <Label htmlFor="expense-category">Type of cost</Label>
            <select
              id="expense-category"
              value={form.category}
              onChange={set("category")}
              className="mt-1.5 h-12 w-full rounded-xl border border-input bg-white px-3 text-base"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="expense-amount">Amount (₦)</Label>
              <Input
                id="expense-amount"
                type="number"
                inputMode="numeric"
                value={form.amount}
                onChange={set("amount")}
                placeholder="0"
                className="mt-1.5 h-12 text-base"
              />
            </div>
            <div>
              <Label htmlFor="expense-date">Date</Label>
              <Input
                id="expense-date"
                type="date"
                value={form.spent_date}
                onChange={set("spent_date")}
                className="mt-1.5 h-12 text-base"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="expense-note">Note (optional)</Label>
            <Textarea id="expense-note" value={form.note} onChange={set("note")} rows={2} className="mt-1.5 text-base" />
          </div>

          <Button
            type="button"
            onClick={save}
            disabled={saving}
            className="min-h-12 w-full bg-brand-navy text-base font-semibold hover:bg-brand-navy/90"
          >
            {saving ? "Saving…" : "Save expense"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}