import {
  Activity,
  Gauge,
  Ruler,
  ShieldCheck,
  Weight,
  Layers3,
} from "lucide-react";

export const firearmTechnicalData = {
  "glock-19": {
    model: "G19",
    generation: "Gen6",
    classification: "Compact",
    caliber: "9 mm Luger",
    system: "Safe Action®",
    features: [
      {
        title: "Gen6 ergonomic frame",
        description: "The manufacturer describes an updated frame with palm swell, thumb rest and an enlarged beavertail.",
      },
      {
        title: "RTF6 grip texture",
        description: "GLOCK describes RTF6 as a combination of two textures, with coverage extended onto the thumb-rest area.",
      },
      {
        title: "Optic-ready system",
        description: "The Gen6 standard-frame models are presented by the manufacturer with an optic-ready system and three optic plates.",
      },
      {
        title: "Flat-faced trigger",
        description: "The Gen6 model is listed with a flat-faced trigger design while retaining the Safe Action® system.",
      },
      {
        title: "Slide serrations",
        description: "The manufacturer describes deeper, angled slide serrations on the Gen6 line.",
      },
      {
        title: "Ambidextrous slide-stop lever",
        description: "GLOCK lists an ambidextrous slide-stop lever as a Gen6 feature.",
      },
    ],
    technicalItems: [
      { label: "Calibre", value: "9 mm Luger", icon: Gauge },
      { label: "System", value: "Safe Action®", icon: ShieldCheck },
      { label: "Standard magazine capacity", value: "15 rounds", icon: Layers3 },
      { label: "Barrel length", value: "102 mm · 4.02 in", icon: Ruler },
      { label: "Weight without magazine", value: "570 g · 20.11 oz", icon: Weight },
      { label: "Weight with empty magazine", value: "640 g · 22.58 oz", icon: Weight },
      { label: "Weight with loaded magazine", value: "825 g · 29.10 oz", icon: Weight },
      { label: "Trigger pull", value: "26 N", icon: Activity },
    ],
    optionalMagazines: "10 / 17 / 24 / 31 / 33 rounds",
    dimensions: [
      { number: "01", label: "Overall length", metric: "185 mm", imperial: "7.28 in" },
      { number: "02", label: "Slide length", metric: "174 mm", imperial: "6.85 in" },
      { number: "03", label: "Overall width", metric: "34.4 mm", imperial: "1.35 in" },
      { number: "04", label: "Slide width", metric: "25.5 mm", imperial: "1.00 in" },
      { number: "05", label: "Height including magazine", metric: "128 mm", imperial: "5.04 in" },
      { number: "06", label: "Sight radius — polymer", metric: "157 mm", imperial: "6.18 in" },
      { number: "06A", label: "Sight radius — steel", metric: "156 mm", imperial: "6.14 in" },
      { number: "06B", label: "Sight radius — GNS", metric: "155 mm", imperial: "6.10 in" },
      { number: "07", label: "Trigger distance", metric: "68 mm", imperial: "2.68 in" },
    ],
    technicalNotes: [
      "Loaded weight depends on the ammunition used.",
      "Trigger pull depends on the configuration.",
      "The manufacturer notes that technical data are rounded, do not reflect tolerances and may change without notice.",
      "Magazine availability may vary by country because of local regulations.",
    ],
    sourceUrl: "https://eu.glock.com/en/Products/Pistols/G19-Gen6",
    technologyUrl: "https://eu.glock.com/en/Technology/Gen6",
  },
} as const;
