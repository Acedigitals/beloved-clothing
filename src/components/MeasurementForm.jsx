import { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { ChevronDown, Loader2, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAsync, listAll } from "@/lib/db";
import { todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function MeasurementForm({ customer, onSaved }) {
  const { data: templates } = useAsync(() => listAll("MeasurementTemplate", {}, { limit: 100 }), []);
  const [templateId, setTemplateId] = useState("");
  const [values, setValues] = useState({});
  const [clothNumber, setClothNumber] = useState("");
  const [outfitName, setOutfitName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [saving, setSaving] = useState(false);

  const template = useMemo(
    () => (templates || []).find((t) => t.id === templateId) || null,
    [templates, templateId],
  );

  const save = async () => {
    if (!template) {
      toast.error("Choose a measurement template first");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.Measurement.create({
        customer_id: customer.id,
        customer_name: customer.name,
        template_id: template.id,
        template_name: template.name,
        outfit_name: outfitName || template.outfit_type || template.name,
        cloth_number: clothNumber,
        quantity: Number(quantity) || 1,
        values,
        sections: template.sections || [],
        taken_on: todayISO(),
      });
      toast.success("Measurements saved");
      setValues({});
      setClothNumber("");
      onSaved?.();
    } catch (e) {
      toast.error("Could not save the measurements");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pt-2">
      <div>
        <Label className="text-sm font-semibold">Measurement template</Label>
        <select
          value={templateId}
          onChange={(e) => {
            setTemplateId(e.target.value);
            setValues({});
          }}
          className="mt-1.5 h-12 w-full rounded-xl border border-input bg-white px-3 text-base"
        >
          <option value="">Choose a template…</option>
          {(templates || []).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-sm font-semibold">Outfit</Label>
          <Input
            value={outfitName}
            onChange={(e) => setOutfitName(e.target.value)}
            placeholder={template?.outfit_type || "Kaftan"}
            className="mt-1.5 h-12 text-base"
          />
        </div>
        <div>
          <Label className="text-sm font-semibold">Cloth number</Label>
          <Input value={clothNumber} onChange={(e) => setClothNumber(e.target.value)} className="mt-1.5 h-12 text-base" />
        </div>
      </div>

      <div>
        <Label className="text-sm font-semibold">Quantity</Label>
        <Input
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          inputMode="numeric"
          className="mt-1.5 h-12 text-base"
        />
      </div>

      {template ? (
        <div className="space-y-2">
          {(template.sections || []).map((section) => (
            <Collapsible key={section.name} defaultOpen>
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl bg-brand-soft px-4 py-3 text-sm font-bold text-brand-navy">
                <span className="flex items-center gap-2">
                  <Ruler className="h-4 w-4" /> {section.name}
                </span>
                <ChevronDown className="h-4 w-4" />
              </CollapsibleTrigger>
              <CollapsibleContent className="grid grid-cols-2 gap-3 px-1 pt-3">
                {(section.fields || []).map((field) => (
                  <div key={field.key}>
                    <Label className="text-xs font-semibold text-muted-foreground">{field.label}</Label>
                    {field.type === "select" ? (
                      <select
                        value={values[field.key] || ""}
                        onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                        className="mt-1 h-11 w-full rounded-xl border border-input bg-white px-2 text-sm"
                      >
                        <option value="">—</option>
                        {(field.options || []).map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        value={values[field.key] || ""}
                        onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                        inputMode={field.type === "number" ? "decimal" : "text"}
                        placeholder={field.type === "number" ? "in" : ""}
                        className={cn("mt-1 h-11 text-sm", field.type === "number" && "num")}
                      />
                    )}
                  </div>
                ))}
              </CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      ) : null}

      <Button
        onClick={save}
        disabled={saving}
        className="min-h-12 w-full bg-brand-navy text-base font-semibold text-white hover:bg-brand-navy/90"
      >
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {saving ? "Saving…" : "Save measurements"}
      </Button>
    </div>
  );
}