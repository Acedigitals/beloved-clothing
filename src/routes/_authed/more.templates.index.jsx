import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ChevronRight, Plus, Ruler, Trash2 } from "lucide-react";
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
import { Loading } from "@/components/ui-bits";
import { listAll, useAsync } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/more/templates/")({
  component: TemplatesPage,
});

const GENDERS = ["Male", "Female", "Child"];

function TemplatesPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", gender: "Male", outfit_type: "" });
  const [toDelete, setToDelete] = useState(null);

  const { data: templates, loading, reload } = useAsync(() => listAll("MeasurementTemplate", {}, { limit: 200 }), []);

  const create = async () => {
    if (!form.name.trim()) {
      toast.error("Give the template a name");
      return;
    }
    try {
      await base44.entities.MeasurementTemplate.create({
        name: form.name.trim(),
        gender: form.gender,
        outfit_type: form.outfit_type,
        sections: [{ name: "Top", fields: [] }],
      });
      toast.success("Template created — now add the fields");
      setOpen(false);
      setForm({ name: "", gender: "Male", outfit_type: "" });
      reload();
    } catch (e) {
      toast.error("Could not create the template");
    }
  };

  const remove = async () => {
    try {
      await base44.entities.MeasurementTemplate.delete(toDelete.id);
      toast.success("Template deleted");
      setToDelete(null);
      reload();
    } catch (e) {
      toast.error("Could not delete the template");
    }
  };

  return (
    <div className="space-y-4 pb-10">
      <Link to="/more" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl text-brand-navy">Measurement templates</h1>
          <p className="mt-1 text-sm text-muted-foreground">Separate sets of fields for men, women and children.</p>
        </div>
        <Button onClick={() => setOpen(true)} className="h-11 bg-brand-navy text-sm text-white">
          <Plus className="mr-1 h-4 w-4" /> New
        </Button>
      </div>

      {loading ? <Loading label="Loading templates…" /> : null}

      {GENDERS.map((g) => {
        const rows = (templates || []).filter((t) => t.gender === g);
        if (!rows.length) return null;
        return (
          <div key={g} className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-gold">{g}</p>
            {rows.map((t) => (
              <div key={t.id} className="card-soft flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-navy">
                  <Ruler className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <Link to="/more/templates/$templateId" params={{ templateId: t.id }} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-navy">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.outfit_type || "Any outfit"} · {(t.sections || []).reduce((s, sec) => s + (sec.fields || []).length, 0)} fields
                  </p>
                </Link>
                <button type="button" onClick={() => setToDelete(t)} className="rounded-lg p-2 text-unpaid">
                  <Trash2 className="h-4 w-4" />
                </button>
                <Link to="/more/templates/$templateId" params={{ templateId: t.id }}>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </div>
            ))}
          </div>
        );
      })}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl text-brand-navy">New template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm font-semibold">Template name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Men's Complete Kaftan"
                className="mt-1.5 h-12 text-base"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">For</Label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setForm({ ...form, gender: g })}
                    className={cn(
                      "min-h-12 rounded-xl border text-sm font-semibold",
                      form.gender === g ? "border-brand-navy bg-brand-navy text-white" : "border-border bg-white text-brand-navy",
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-sm font-semibold">Outfit type</Label>
              <Input
                value={form.outfit_type}
                onChange={(e) => setForm({ ...form, outfit_type: e.target.value })}
                placeholder="Kaftan, Suit, Gown…"
                className="mt-1.5 h-12 text-base"
              />
            </div>
            <Button onClick={create} className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white">
              Create template
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Measurements already taken with it keep their own copy. This only removes the template.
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
    </div>
  );
}