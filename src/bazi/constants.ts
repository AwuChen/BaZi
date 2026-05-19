import type { Element, TenRelation } from "@4n6h4x0r/stem-branch";
import { GENERATIVE_CYCLE, CONQUERING_CYCLE } from "@4n6h4x0r/stem-branch";

export const TEN_GOD_GROUPS = {
  companion: ["比肩", "劫財"] as TenRelation[],
  output: ["食神", "傷官"] as TenRelation[],
  wealth: ["偏財", "正財"] as TenRelation[],
  officer: ["七殺", "正官"] as TenRelation[],
  resource: ["偏印", "正印"] as TenRelation[],
};

export const TEN_GOD_ENGLISH: Record<TenRelation, string> = {
  比肩: "Companion (Bi Jian)",
  劫財: "Rob Wealth (Jie Cai)",
  食神: "Eating God (Shi Shen)",
  傷官: "Hurting Officer (Shang Guan)",
  偏財: "Indirect Wealth (Pian Cai)",
  正財: "Direct Wealth (Zheng Cai)",
  七殺: "Seven Killings (Qi Sha)",
  正官: "Direct Officer (Zheng Guan)",
  偏印: "Indirect Resource (Pian Yin)",
  正印: "Direct Resource (Zheng Yin)",
};

export const ELEMENT_ENGLISH: Record<Element, string> = {
  木: "Wood",
  火: "Fire",
  土: "Earth",
  金: "Metal",
  水: "Water",
};

export const STRENGTH_LABEL_ENGLISH: Record<string, string> = {
  strong: "Strong (身强)",
  weak: "Weak (身弱)",
  balanced: "Balanced (中和)",
};

export function elementGenerates(from: Element, to: Element): boolean {
  return GENERATIVE_CYCLE[from] === to;
}

export function elementConquers(from: Element, to: Element): boolean {
  return CONQUERING_CYCLE[from] === to;
}

export function supportingElement(dayMasterElement: Element): Element {
  for (const [element, generated] of Object.entries(GENERATIVE_CYCLE) as [
    Element,
    Element,
  ][]) {
    if (generated === dayMasterElement) {
      return element;
    }
  }

  return dayMasterElement;
}

export function drainingElement(dayMasterElement: Element): Element {
  return GENERATIVE_CYCLE[dayMasterElement];
}

export function controllingElement(dayMasterElement: Element): Element {
  for (const [element, conquered] of Object.entries(CONQUERING_CYCLE) as [
    Element,
    Element,
  ][]) {
    if (conquered === dayMasterElement) {
      return element;
    }
  }

  return dayMasterElement;
}

export function elementControlledBy(dayMasterElement: Element): Element {
  return CONQUERING_CYCLE[dayMasterElement];
}

export function tenGodCategory(
  relation: TenRelation,
): keyof typeof TEN_GOD_GROUPS {
  for (const [category, relations] of Object.entries(TEN_GOD_GROUPS)) {
    if (relations.includes(relation)) {
      return category as keyof typeof TEN_GOD_GROUPS;
    }
  }

  return "companion";
}

export function favorableElementsForStrength(
  strength: "strong" | "weak" | "balanced",
  dayMasterElement: Element,
): Element[] {
  if (strength === "strong") {
    return [
      drainingElement(dayMasterElement),
      elementControlledBy(dayMasterElement),
      controllingElement(dayMasterElement),
    ];
  }

  if (strength === "weak") {
    return [dayMasterElement, supportingElement(dayMasterElement)];
  }

  return [
    supportingElement(dayMasterElement),
    drainingElement(dayMasterElement),
    elementControlledBy(dayMasterElement),
  ];
}

export function tabooElementsForStrength(
  strength: "strong" | "weak" | "balanced",
  dayMasterElement: Element,
): Element[] {
  const favorable = favorableElementsForStrength(strength, dayMasterElement);
  const all: Element[] = ["木", "火", "土", "金", "水"];
  return all.filter((element) => !favorable.includes(element));
}

const ELEMENT_ORDER: Element[] = ["木", "火", "土", "金", "水"];

const ELEMENT_TEN_GOD_PAIR: Record<number, TenRelation[]> = {
  0: ["比肩", "劫財"],
  1: ["食神", "傷官"],
  2: ["偏財", "正財"],
  3: ["七殺", "正官"],
  4: ["偏印", "正印"],
};

export function tenGodsForElements(
  dayMasterElement: Element,
  elements: Element[],
): TenRelation[] {
  const dmIndex = ELEMENT_ORDER.indexOf(dayMasterElement);
  const relations: TenRelation[] = [];

  for (const element of elements) {
    const offset =
      (ELEMENT_ORDER.indexOf(element) - dmIndex + ELEMENT_ORDER.length) %
      ELEMENT_ORDER.length;
    relations.push(...ELEMENT_TEN_GOD_PAIR[offset]);
  }

  return [...new Set(relations)];
}
