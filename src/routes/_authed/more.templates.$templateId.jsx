import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowLeft, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loading } from "@/components/ui-bits";
import { useAsync } from "@/lib/db";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/more/templates/$templateId")({
  component: TemplateEditor,
});

const slug = (text) =>
  `${String(text || "field").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}_${Math.random().toString(36).slice(2, 5)}`;

function TemplateEditor() {
  const { templateId } = useParams({ from: "/_authed/more/templates/$templateId" });
  const [name, setName] = useState("");
  const [sections, setSections] = useState([]);
  const [saving, setSaving] = useState(false);

  const { loading } = useAsync(async () => {
    const t = await base44.entities.MeasurementTemplate.get(templateId);
    setName(t.name || "");
    setSections(t.sections || []);
    return t;
  }, [templateId]);

  useEffect(() => {}, []);

  const patchSection = (si, patch) => setSections((rows) => rows.map((s, i) => (i === si ? { ...s, ...patch } : s)));

  const moveSection = (si, dir) =>
    setSections((rows) => {
      const next = [...rows];
      const target = si + dir;
      if (target < 0 || target >= next.length) return rows;
      [next[si], next[target]] = [next[target], next[si]];
      return next;
    });

  const addField = (si) =>
    setSections((rows) =>
      rows.map((s, i) =>
        i === si
          ? { ...s, fields: [...(s.fields || []), { key: slug("field"), label: "", type: "number", options: [] }] }
          : s,
      ),
    );

  const patchField = (si, fi, patch) =>
    setSections((rows) =>
      rows.map((s, i) =>
        i === si ? { ...s, fields: (s.fields || []).map((f, j) => (j === fi ? { ...f, ...patch } : f)) } : s,
      ),
    );

  const removeField = (si, fi) =>
    setSections((rows) =>
      rows.map((s, i) => (i === si ? { ...s, fields: (s.fields || []).filter((_, j) => j !== fi) } : s)),
    );

  const moveField = (si, fi, dir) =>
    setSections((rows) =>
      rows.map((s, i) => {
        if (i !== si) return s;
        const fields = [...(s.fields || [])];
        const target = fi + dir;
        if (target < 0 || target >= fields.length) return s;
        [fields[fi], fields[target]] = [fields[target], fields[fi]];
        return { ...s, fields };
      }),
    );

  const save = async () => {
    setSaving(true);
    try {
      await base44.entities.MeasurementTemplate.update(templateId, { name, sections });
      toast.success("Template saved");
    } catch (e) {
      toast.error("Could not save the template");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading template…" />;

  return (
    <div className="space-y-4 pb-12">
      <Link to="/more/templates" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-navy">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="card-soft p-4">
        <Label className="text-sm font-semibold">Template name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 h-12 text-base" />
      </div>

      {sections.map((section, si) => (
        <div key={si} className="card-soft p-4">
          <div className="flex items-center gap-2">
            <Input
              value={section.name}
              onChange={(e) => patchSection(si, { name: e.target.value })}
              className="h-11 flex-1 text-sm font-bold"
            />
            <button type="button" onClick={() => moveSection(si, -1)} className="rounded-lg border border-border p-2 text-brand-navy">
              <ArrowUp className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => moveSection(si, 1)} className="rounded-lg border border-border p-2 text-brand-navy">
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSections((rows) => rows.filter((_, i) => i !== si))}
              className="rounded-lg border border-border p-2 text-unpaid"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {(section.fields || []).map((field, fi) => (
              <div key={field.key} className="rounded-xl border border-border/70 p-2.5">
                <div className="flex items-center gap-2">
                  <Input
                    value={field.label}
                    onChange={(e) => patchField(si, fi, { label: e.target.value })}
                    placeholder="Field name e.g. Chest"
                    className="h-10 flex-1 text-sm"
                  />
                  <select
                    value={field.type}
                    onChange={(e) => patchField(si, fi, { type: e.target.value })}
                    className="h-10 rounded-lg border border-input bg-white px-1 text-xs"
                  >
                    <option value="number">Number</option>
                    <option value="select">Dropdown</option>
                    <option value="text">Text</option>
                  </select>
                  <button type="button" onClick={() => moveField(si, fi, -1)} className="p-1 text-muted-foreground">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => moveField(si, fi, 1)} className="p-1 text-muted-foreground">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => removeField(si, fi)} className="p-1 text-unpaid">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {field.type === "select" ? (
                  <Input
                    value={(field.options || []).join(", ")}
                    onChange={(e) =>
                      patchField(si, fi, {
                        options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean),
                      })
                    }
                    placeholder="Options separated by commas"
                    className="mt-2 h-9 text-xs"
                  />
                ) : null}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => addField(si)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-gold bg-brand-soft py-2.5 text-xs font-bold text-brand-navy"
          >
            <Plus className="h-3.5 w-3.5" /> Add field to {section.name || "section"}
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => setSections((rows) => [...rows, { name: "New section", fields: [] }])}
        className={cn("flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-navy/40 py-3 text-sm font-bold text-brand-navy")}
      >
        <Plus className="h-4 w-4" /> Add section
      </button>

      <Button
        onClick={save}
        disabled={saving}
        className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
      >
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {saving ? "Saving…" : "Save template"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">All measurements are in inches. Fractions like 9 1/2 are allowed.</p>
    </div>
  );
}