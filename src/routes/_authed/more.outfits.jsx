import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Plus, Shirt, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { Loading, Money } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";

export const Route = createFileRoute("/_authed/more/outfits")({
  component: OutfitsPage,
});

const EMPTY = { name: "", category: "Native", default_price: "" };

function OutfitsPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const { data: outfits, loading, reload } = useAsync(
    () => listAll("OutfitType", {}, { sort: "sort_order", limit: 300 }),
    [],
  );

  const groups = useMemo(() => {
    const map = {};
    (outfits || []).forEach((o) => {
      const key = o.category || "Other";
      map[key] = map[key] || [];
      map[key].push(o);
    });
    return map;
  }, [outfits]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (outfit) => {
    setEditing(outfit);
    setForm({ name: outfit.name, category: outfit.category || "Native", default_price: outfit.default_price ?? "" });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Enter the outfit name");
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || "Other",
      default_price: Number(form.default_price) || 0,
      sort_order: editing?.sort_order ?? (outfits || []).length,
    };
    try {
      if (editing) await base44.entities.OutfitType.update(editing.id, payload);
      else await base44.entities.OutfitType.create(payload);
      toast.success("Outfit saved");
      setOpen(false);
      reload();
    } catch (e) {
      toast.error("Could not save the outfit");
    }
  };

  const remove = async () => {
    try {
      await base44.entities.OutfitType.delete(toDelete.id);
      toast.success("Outfit deleted");
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error("Could not delete the outfit");
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <Link to="/more" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl text-brand-navy">Outfits &amp; prices</h1>
          <p className="mt-1 text-sm text-muted-foreground">Default prices can still be changed on any order.</p>
        </div>
        <Button onClick={openNew} className="h-11 bg-brand-navy text-sm text-white">
          <Plus className="mr-1 h-4 w-4" /> Add
        </Button>
      </div>

      {loading ? <Loading label="Loading outfits…" /> : null}

      {Object.keys(groups).map((category) => (
        <div key={category} className="card-soft p-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-gold">
            <Shirt className="h-3.5 w-3.5" /> {category}
          </p>
          <div className="divide-y divide-border/60">
            {groups[category].map((o) => (
              <div key={o.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-semibold text-brand-navy">{o.name}</p>
                  <Money value={o.default_price} className="text-xs text-muted-foreground" />
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openEdit(o)} className="rounded-lg p-2 text-brand-navy hover:bg-brand-soft">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setToDelete(o)} className="rounded-lg p-2 text-unpaid hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl text-brand-navy">
              {editing ? "Edit outfit" : "New outfit"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm font-semibold">Outfit name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 h-12 text-base" />
            </div>
            <div>
              <Label className="text-sm font-semibold">Category</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Native, Western, Casual…"
                className="mt-1.5 h-12 text-base"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">Default price (₦)</Label>
              <Input
                value={form.default_price}
                onChange={(e) => setForm({ ...form, default_price: e.target.value })}
                inputMode="numeric"
                className="mt-1.5 h-12 text-base"
              />
            </div>
            <Button onClick={save} className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white">
              Save outfit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Orders already saved keep their own copy. This only removes it from the list of outfits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-unpaid text-white hover:bg-unpaid/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {!loading && !Object.keys(groups).length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No outfits yet. Tap Add to create one.</p>
      ) : null}
      <p className="text-center text-xs text-muted-foreground">Prices are in Naira.</p>
    </div>
  );
}