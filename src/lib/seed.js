import { base44 } from "@/api/base44Client";
import { DEFAULT_SETTINGS, DEFAULT_TEMPLATES, ensureSettings } from "@/lib/settings";

const KAFTAN_SECTIONS = [
  {
    name: "Top",
    fields: [
      { key: "top_length_type", label: "Top Length Type", type: "select", options: ["Knee length", "Ankle length"] },
      { key: "normal_top_length", label: "Normal Top Length", type: "number" },
      { key: "knee_length_top", label: "Knee Length Top", type: "number" },
      { key: "ankle_length_top", label: "Ankle Length Top", type: "number" },
      { key: "shoulder_width", label: "Shoulder Width", type: "number" },
      { key: "sleeve_type", label: "Sleeve Type", type: "select", options: ["Short", "3 quarter", "Long"] },
      { key: "short_sleeve_length", label: "Short Sleeve Length", type: "number" },
      { key: "bicep", label: "Bicep", type: "number" },
      { key: "three_quarter_sleeve_length", label: "3/4 Sleeve Length", type: "number" },
      { key: "three_quarter_cuff", label: "3 Quarter Cuff", type: "number" },
      { key: "long_sleeve_length", label: "Long Sleeve Length", type: "number" },
      { key: "wrist_circumference", label: "Wrist Circumference", type: "number" },
      { key: "chest", label: "Chest", type: "number" },
      { key: "stomach", label: "Stomach", type: "number" },
      { key: "head", label: "Head", type: "number" },
      { key: "neck", label: "Neck", type: "number" },
      { key: "half_length", label: "Half Length", type: "number" },
      { key: "waist", label: "Waist", type: "number" },
    ],
  },
  {
    name: "Trouser",
    fields: [
      { key: "trouser_type", label: "Trouser Type", type: "select", options: ["Joggers", "Straight", "Slim fit", "Palazzo"] },
      { key: "trouser_length", label: "Trouser Length", type: "number" },
      { key: "hip_circumference", label: "Hip Circumference", type: "number" },
      { key: "trouser_knee_length", label: "Knee Length", type: "number" },
      { key: "thigh_circumference", label: "Thigh Circumference", type: "number" },
      { key: "knee_circumference", label: "Knee Circumference", type: "number" },
      { key: "calf_length", label: "Calf Length", type: "number" },
      { key: "calf_circumference", label: "Calf Circumference", type: "number" },
      { key: "ankle_circumference", label: "Ankle Circumference", type: "number" },
      { key: "crotch", label: "Crotch", type: "number" },
    ],
  },
  {
    name: "Robe",
    fields: [
      { key: "robe_length", label: "Robe Length", type: "number" },
      { key: "robe_sleeve", label: "Robe Sleeve", type: "number" },
      { key: "robe_shoulder", label: "Robe Shoulder", type: "number" },
    ],
  },
];

const BASIC_SECTIONS = [
  {
    name: "Top",
    fields: [
      { key: "shoulder_width", label: "Shoulder Width", type: "number" },
      { key: "chest", label: "Chest", type: "number" },
      { key: "stomach", label: "Stomach", type: "number" },
      { key: "waist", label: "Waist", type: "number" },
      { key: "top_length", label: "Top Length", type: "number" },
      { key: "sleeve_type", label: "Sleeve Type", type: "select", options: ["Short", "3 quarter", "Long"] },
      { key: "sleeve_length", label: "Sleeve Length", type: "number" },
      { key: "neck", label: "Neck", type: "number" },
    ],
  },
];

const TROUSER_SECTIONS = [
  {
    name: "Trouser",
    fields: [
      { key: "trouser_type", label: "Trouser Type", type: "select", options: ["Joggers", "Straight", "Slim fit"] },
      { key: "trouser_length", label: "Trouser Length", type: "number" },
      { key: "waist", label: "Waist", type: "number" },
      { key: "hip_circumference", label: "Hip Circumference", type: "number" },
      { key: "thigh_circumference", label: "Thigh Circumference", type: "number" },
      { key: "knee_circumference", label: "Knee Circumference", type: "number" },
      { key: "ankle_circumference", label: "Ankle Circumference", type: "number" },
      { key: "crotch", label: "Crotch", type: "number" },
    ],
  },
];

const OUTFITS = [
  ["Suit", "Western", 65000],
  ["Waistcoat", "Western", 18000],
  ["Shirt", "Western", 12000],
  ["Trousers", "Western", 15000],
  ["Tie", "Western", 5000],
  ["Agbada", "Native", 45000],
  ["Kaftan", "Native", 30000],
  ["Danshiki", "Native", 22000],
  ["Caps", "Native", 4000],
  ["School Uniform", "Casual", 9000],
  ["Lab Coat", "Casual", 14000],
  ["Scrubs", "Casual", 13000],
  ["Surgery Cap", "Casual", 3000],
  ["Security Wear", "Uniforms", 20000],
  ["Pilot Wear", "Uniforms", 35000],
];

let seedPromise = null;

export function ensureSeed() {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      await ensureSettings();
      const outfitCount = await base44.entities.OutfitType.count({});
      if (!outfitCount) {
        await base44.entities.OutfitType.bulkCreate(
          OUTFITS.map(([name, category, default_price], i) => ({ name, category, default_price, sort_order: i })),
        );
      }
      const templateCount = await base44.entities.MeasurementTemplate.count({});
      if (!templateCount) {
        await base44.entities.MeasurementTemplate.bulkCreate([
          { name: "Men's Complete Kaftan", gender: "Male", outfit_type: "Kaftan", sections: KAFTAN_SECTIONS },
          { name: "Men's Suit", gender: "Male", outfit_type: "Suit", sections: BASIC_SECTIONS },
          { name: "Men's Shirt", gender: "Male", outfit_type: "Shirt", sections: BASIC_SECTIONS },
          { name: "Men's Trousers", gender: "Male", outfit_type: "Trousers", sections: TROUSER_SECTIONS },
          {
            name: "Women's Gown",
            gender: "Female",
            outfit_type: "Agbada",
            sections: [
              {
                name: "Top",
                fields: [
                  { key: "bust", label: "Bust", type: "number" },
                  { key: "under_bust", label: "Under Bust", type: "number" },
                  { key: "waist", label: "Waist", type: "number" },
                  { key: "hip", label: "Hip", type: "number" },
                  { key: "shoulder", label: "Shoulder", type: "number" },
                  { key: "gown_length", label: "Gown Length", type: "number" },
                  { key: "sleeve_type", label: "Sleeve Type", type: "select", options: ["Sleeveless", "Short", "3 quarter", "Long"] },
                  { key: "sleeve_length", label: "Sleeve Length", type: "number" },
                ],
              },
            ],
          },
        ]);
      }
    } catch (e) {
      seedPromise = null;
    }
  })();
  return seedPromise;
}

export { DEFAULT_SETTINGS, DEFAULT_TEMPLATES };