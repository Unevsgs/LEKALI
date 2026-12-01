import type { TemplateType } from '@/features/catalog/types';

type FieldKind = 'text' | 'number' | 'list' | 'toggle' | 'select';

export interface TemplateField {
  key: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  hint?: string;
  options?: string[];
  min?: number;
  max?: number;
  required?: boolean;
}

export const templateFields: Record<TemplateType, TemplateField[]> = {
  physical: [
    { key: 'warranty', label: 'Warranty', kind: 'text', placeholder: '1 yr official warranty', required: true },
    { key: 'variants', label: 'Variants', kind: 'list', placeholder: 'Black, Blue, 8/128 GB', hint: 'Separate options with commas.' },
  ],
  perishable: [
    { key: 'weight', label: 'Pack size', kind: 'text', placeholder: '1 kg', required: true },
    { key: 'bestBeforeDays', label: 'Best before (days)', kind: 'number', min: 1, max: 365, required: true },
    { key: 'sameDay', label: 'Same-day delivery in the Valley', kind: 'toggle' },
  ],
  origin: [
    { key: 'origin', label: 'Origin', kind: 'text', placeholder: 'Kanyam, Ilam · 1,800 m', required: true },
    { key: 'grade', label: 'Grade', kind: 'text', placeholder: 'FTGFOP1', required: true },
    { key: 'harvest', label: 'Harvest / batch', kind: 'text', placeholder: 'Spring flush 2026' },
    { key: 'unit', label: 'Sold per', kind: 'text', placeholder: '100 g', required: true },
    { key: 'notes', label: 'Tasting notes', kind: 'list', placeholder: 'Floral, Muscatel, Honeyed', hint: 'Separate with commas.' },
  ],
  digital: [
    { key: 'delivery', label: 'How it is delivered', kind: 'text', placeholder: 'Key by email in 2 min', required: true },
    { key: 'validity', label: 'Validity', kind: 'text', placeholder: '12 months' },
  ],
  classified: [
    { key: 'condition', label: 'Condition (1 to 10)', kind: 'number', min: 1, max: 10, required: true },
    { key: 'negotiable', label: 'Price is negotiable', kind: 'toggle' },
  ],
  service: [
    { key: 'rateUnit', label: 'Price per', kind: 'select', options: ['visit', 'hour', 'day', 'project'], required: true },
    { key: 'nextSlot', label: 'Next available', kind: 'text', placeholder: 'Tomorrow, 10:00 AM' },
    { key: 'area', label: 'Service area', kind: 'text', placeholder: 'Kathmandu Valley', required: true },
  ],
  vehicle: [
    { key: 'year', label: 'Model year', kind: 'number', min: 1980, max: 2030, required: true },
    { key: 'km', label: 'Kilometres driven', kind: 'number', min: 0, max: 2000000, required: true },
    { key: 'fuel', label: 'Fuel', kind: 'select', options: ['Petrol', 'Diesel', 'Electric', 'Hybrid'], required: true },
  ],
  property: [
    { key: 'listing', label: 'Listing for', kind: 'select', options: ['Rent', 'Sale'], required: true },
    { key: 'beds', label: 'Bedrooms', kind: 'number', min: 0, max: 50, required: true },
    { key: 'area', label: 'Size', kind: 'text', placeholder: '1,150 sq ft or 4 aana', required: true },
  ],
};

export type FieldValues = Record<string, string | boolean>;

export function emptyValues(template: TemplateType): FieldValues {
  return Object.fromEntries(templateFields[template].map((f) => [f.key, f.kind === 'toggle' ? false : f.kind === 'select' ? f.options![0] : '']));
}

export function valuesFromAttributes(template: TemplateType, attrs: Record<string, unknown>): FieldValues {
  const values = emptyValues(template);
  for (const f of templateFields[template]) {
    const v = attrs[f.key];
    if (f.kind === 'toggle') values[f.key] = v === true;
    else if (f.kind === 'list' && Array.isArray(v)) values[f.key] = v.join(', ');
    else if (v != null) values[f.key] = String(v);
  }
  return values;
}

export function buildAttributes(template: TemplateType, values: FieldValues): { attributes: Record<string, unknown> } | { error: string } {
  const attributes: Record<string, unknown> = {};
  for (const f of templateFields[template]) {
    const raw = values[f.key];
    if (f.kind === 'toggle') {
      attributes[f.key] = raw === true;
      continue;
    }
    const text = String(raw ?? '').trim();
    if (!text) {
      if (f.required) return { error: `${f.label} is required.` };
      continue;
    }
    if (text.length > 120) return { error: `${f.label} is too long.` };
    if (f.kind === 'number') {
      const n = Number(text);
      if (!Number.isFinite(n) || (f.min != null && n < f.min) || (f.max != null && n > f.max)) return { error: `${f.label} must be between ${f.min} and ${f.max}.` };
      attributes[f.key] = n;
    } else if (f.kind === 'list') {
      attributes[f.key] = text.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8);
    } else if (f.kind === 'select') {
      if (!f.options!.includes(text)) return { error: `Choose a valid ${f.label.toLowerCase()}.` };
      attributes[f.key] = text;
    } else {
      attributes[f.key] = text;
    }
  }
  return { attributes };
}

export const purchasableTemplates: TemplateType[] = ['physical', 'perishable', 'origin', 'digital'];
