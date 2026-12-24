import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Money } from "@/components/ui-bits";
import CustomerDialog from "@/components/CustomerDialog";
import { listAll, useAsync } from "@/lib/db";
import { addDays, naira, todayISO } from "@/lib/format";
import { createOrder } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

const STEPS = ["Customer", "Items", "Dates & payment", "Review"];
const STATUSES = ["Received", "Cutting", "Sewing", "Trial", "Ready", "Delivered"];

export default function NewOrderWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [customerId, setCustomerId] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [issueDate, setIssueDate] = useState(todayISO());
  const [trialDate, setTrialDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(addDays(todayISO(), 10));
  const [status, setStatus] = useState("Received");
  const [advance, setAdvance] = useState("");
  const [advanceTouched, setAdvanceTouched] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const { data: customers, reload: reloadCustomers } = useAsync(() => listAll("Customer", {}, { limit: 300 }), []);
  const { data: outfits } = useAsync(() => listAll("OutfitType", {}, { sort: "sort_order", limit: 200 }), []);
  const { data: measurements, reload: reloadMeasurements } = useAsync(
    () => (customerId ? listAll("Measurement", { customer_id: customerId }, { limit: 100 }) : Promise.resolve([])),
    [customerId],
  );

  const customer = (customers || []).find((c) => c.id === customerId) || null;

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = customers || [];
    if (!q) return rows;
    return rows.filter((c) => `${c.name} ${c.phone || ""}`.toLowerCase().includes(q));
  }, [customers, search]);

  const total = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);
  const advanceValue = Math.min(Number(advance) || 0, total);
  const balance = Math.max(0, total - advanceValue);

  useEffect(() => {
    if (step === 3 && !advanceTouched) setAdvance(String(Math.round(total * 0.7)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, total]);

  const addItem = () => setItems((rows) => [...rows, { name: "", outfit_type: "", quantity: 1, unit_price: 0, cloth_number: "", notes: "", measurement_id: "" }]);

  const updateItem = (index, patch) =>
    setItems((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const removeItem = (index) => setItems((rows) => rows.filter((_, i) => i !== index));

  const pickOutfit = (index, outfitName) => {
    const outfit = (outfits || []).find((o) => o.name === outfitName);
    updateItem(index, { name: outfitName, outfit_type: outfit?.category || "", unit_price: outfit?.default_price || 0 });
  };

  const next = () => {
    if (step === 1 && !customer) return toast.error("Choose a customer first");
    if (step === 2 && (!items.length || items.some((i) => !i.name))) return toast.error("Add at least one outfit");
    if (step === 3 && !deliveryDate) return toast.error("Choose a delivery date");
    setStep((s) => Math.min(4, s + 1));
  };

  const save = async () => {
    setSaving(true);
    try {
      const order = await createOrder({
        data: {
          customer_id: customer.id,
          customer_name: customer.name,
          customer_phone: customer.phone || "",
          customer_address: customer.address || "",
          items: items.map((i) => ({ ...i, quantity: Number(i.quantity) || 1, unit_price: Number(i.unit_price) || 0 })),
          issue_date: issueDate,
          trial_date: trialDate || "",
          delivery_date: deliveryDate,
          status,
          tax_rate: 0,
          advance: advanceValue,
          notes,
          language: customer.language || "en",
        },
      });
      toast.success(`Order ${order.invoice_number} saved`);
      navigate({ to: "/orders/$orderId", params: { orderId: order.id } });
    } catch (e) {
      toast.error("Could not save the order. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-10">
      <div>
        <h1 className="font-heading text-2xl text-brand-navy">New order</h1>
        <p className="mt-1 text-sm text-muted-foreground">Step {step} of 4 · {STEPS[step - 1]}</p>
        <div className="mt-3 flex gap-1.5">
          {STEPS.map((s, i) => (
            <div key={s} className={cn("h-1.5 flex-1 rounded-full", i < step ? "bg-brand-gold" : "bg-border")} />
          ))}
        </div>
      </div>

      {step === 1 ? (
        <div className="space-y-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name or phone"
            className="h-12 text-base"
          />
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-gold bg-brand-soft py-3 text-sm font-bold text-brand-navy"
          >
            <UserPlus className="h-4 w-4" /> Add a new customer
          </button>
          <div className="space-y-2">
            {filteredCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCustomerId(c.id)}
                className={cn(
                  "card-soft flex w-full items-center justify-between px-4 py-3 text-left",
                  customerId === c.id && "ring-2 ring-brand-gold",
                )}
              >
                <div>
                  <p className="font-semibold text-brand-navy">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone || "No phone"} · {c.gender}</p>
                </div>
                {customerId === c.id ? <Check className="h-5 w-5 text-brand-gold" /> : null}
              </button>
            ))}
            {!filteredCustomers.length ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No customer found. Add a new one above.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="card-soft space-y-3 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-brand-navy">Item {index + 1}</p>
                <button type="button" onClick={() => removeItem(index)} className="text-unpaid">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div>
                <Label className="text-xs font-semibold">Outfit</Label>
                <select
                  value={item.name}
                  onChange={(e) => pickOutfit(index, e.target.value)}
                  className="mt-1 h-12 w-full rounded-xl border border-input bg-white px-3 text-base"
                >
                  <option value="">Choose outfit…</option>
                  {(outfits || []).map((o) => (
                    <option key={o.id} value={o.name}>
                      {o.category} — {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">Quantity</Label>
                  <Input
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: e.target.value })}
                    inputMode="numeric"
                    className="mt-1 h-12 text-base"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Unit price (₦)</Label>
                  <Input
                    value={item.unit_price}
                    onChange={(e) => updateItem(index, { unit_price: e.target.value })}
                    inputMode="numeric"
                    className="mt-1 h-12 text-base"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">Cloth number</Label>
                  <Input
                    value={item.cloth_number}
                    onChange={(e) => updateItem(index, { cloth_number: e.target.value })}
                    className="mt-1 h-12 text-base"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Measurement</Label>
                  <select
                    value={item.measurement_id}
                    onChange={(e) => updateItem(index, { measurement_id: e.target.value })}
                    className="mt-1 h-12 w-full rounded-xl border border-input bg-white px-2 text-sm"
                  >
                    <option value="">None</option>
                    {(measurements || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.template_name} · {m.taken_on}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label className="text-xs font-semibold">Notes</Label>
                <Input
                  value={item.notes}
                  onChange={(e) => updateItem(index, { notes: e.target.value })}
                  placeholder="Style, colour, fabric"
                  className="mt-1 h-12 text-base"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addItem}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-gold bg-brand-soft py-3 text-sm font-bold text-brand-navy"
          >
            <Plus className="h-4 w-4" /> Add another outfit
          </button>
          {measurements && measurements.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No saved measurements for this customer yet. You can add them from the customer's page.
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 3 ? (
        <div className="card-soft space-y-4 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-semibold">Issue date</Label>
              <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="mt-1 h-12 text-base" />
            </div>
            <div>
              <Label className="text-xs font-semibold">Trial date (optional)</Label>
              <Input type="date" value={trialDate} onChange={(e) => setTrialDate(e.target.value)} className="mt-1 h-12 text-base" />
            </div>
          </div>
          <div>
            <Label className="text-xs font-semibold">Delivery date</Label>
            <Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="mt-1 h-12 text-base" />
          </div>
          <div>
            <Label className="text-xs font-semibold">Status</Label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-input bg-white px-3 text-base"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded-xl bg-brand-soft p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-brand-navy/70">Order total</span>
              <Money value={total} className="font-heading text-lg text-brand-navy" />
            </div>
            <div className="mt-3">
              <Label className="text-xs font-semibold">Advance paid now (₦)</Label>
              <Input
                value={advance}
                onChange={(e) => {
                  setAdvance(e.target.value);
                  setAdvanceTouched(true);
                }}
                inputMode="numeric"
                className="mt-1 h-12 bg-white text-lg font-semibold"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">We suggest 70% of the total.</p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-brand-navy/10 pt-2 text-sm">
              <span className="text-brand-navy/70">Balance due</span>
              <Money value={balance} className="font-bold text-unpaid" />
            </div>
          </div>
          <div>
            <Label className="text-xs font-semibold">Order notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 min-h-20 text-base" />
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-3">
          <div className="card-soft p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Customer</p>
            <p className="font-heading text-lg text-brand-navy">{customer?.name}</p>
            <p className="text-sm text-muted-foreground">{customer?.phone}</p>
          </div>
          <div className="card-soft p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Items</p>
            <div className="mt-2 space-y-1.5">
              {items.map((i, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-brand-navy">
                    {i.name} × {i.quantity}
                  </span>
                  <Money value={(Number(i.quantity) || 0) * (Number(i.unit_price) || 0)} className="font-semibold" />
                </div>
              ))}
            </div>
          </div>
          <div className="card-soft space-y-1.5 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivery</span>
              <span className="font-semibold">{deliveryDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <Money value={total} className="font-semibold" />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Advance</span>
              <Money value={advanceValue} className="font-semibold text-paid" />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Balance</span>
              <Money value={balance} className="font-bold text-unpaid" />
            </div>
          </div>
          <p className="px-1 text-xs text-muted-foreground">Invoice number is created automatically when you save.</p>
        </div>
      ) : null}

      <div className="flex gap-2">
        {step > 1 ? (
          <Button variant="outline" onClick={() => setStep((s) => s - 1)} className="h-12 flex-1 text-base">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        ) : null}
        {step < 4 ? (
          <Button onClick={next} className="h-12 flex-[2] bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90">
            Continue <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button
            onClick={save}
            disabled={saving}
            className="h-12 flex-[2] bg-brand-gold text-base font-bold text-brand-navy hover:bg-brand-gold/90"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
            {saving ? "Saving…" : "Save order"}
          </Button>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">Total so far: {naira(total)}</p>

      <CustomerDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSaved={(c) => {
          reloadCustomers();
          reloadMeasurements();
          setCustomerId(c.id);
        }}
      />
    </div>
  );
}