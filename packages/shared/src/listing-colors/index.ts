/** Common car colors — used by color picker (label key maps to i18n). */
export interface CarColorOption {
  id: string;
  hex: string;
  labelKey: string;
}

export const CAR_COLOR_OPTIONS: CarColorOption[] = [
  { id: 'black', hex: '#1a1a1a', labelKey: 'color.black' },
  { id: 'white', hex: '#f5f5f5', labelKey: 'color.white' },
  { id: 'silver', hex: '#c0c0c0', labelKey: 'color.silver' },
  { id: 'gray', hex: '#6b7280', labelKey: 'color.gray' },
  { id: 'blue', hex: '#2563eb', labelKey: 'color.blue' },
  { id: 'red', hex: '#dc2626', labelKey: 'color.red' },
  { id: 'green', hex: '#16a34a', labelKey: 'color.green' },
  { id: 'brown', hex: '#92400e', labelKey: 'color.brown' },
  { id: 'beige', hex: '#d4b896', labelKey: 'color.beige' },
  { id: 'orange', hex: '#ea580c', labelKey: 'color.orange' },
  { id: 'yellow', hex: '#eab308', labelKey: 'color.yellow' },
  { id: 'purple', hex: '#7c3aed', labelKey: 'color.purple' },
];

export function findColorByLabel(label: string): CarColorOption | undefined {
  const q = label.trim().toLowerCase();
  return CAR_COLOR_OPTIONS.find(
    (c) => c.id === q || c.hex.toLowerCase() === q,
  );
}
