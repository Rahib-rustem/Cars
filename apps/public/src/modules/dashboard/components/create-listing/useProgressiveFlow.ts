import { useEffect, useState } from 'react';

export function useProgressiveFlow<TField extends string>(
  fieldOrder: readonly TField[],
  initialField: TField,
) {
  const [activeField, setActiveField] = useState<TField | 'complete'>(initialField);
  const [confirmedFields, setConfirmedFields] = useState<Set<TField>>(new Set());
  const [skippedFields, setSkippedFields] = useState<Set<TField>>(new Set());
  const [editingField, setEditingField] = useState<TField | null>(null);

  function resolveNext(confirmed: Set<TField>, skipped: Set<TField>): TField | 'complete' {
    for (const field of fieldOrder) {
      if (skipped.has(field)) continue;
      if (!confirmed.has(field)) return field;
    }
    return 'complete';
  }

  useEffect(() => {
    if (editingField) return;
    setActiveField(resolveNext(confirmedFields, skippedFields));
  }, [confirmedFields, skippedFields, editingField, fieldOrder]);

  function finishSelection() {
    if (activeField === 'complete') return;
    const field = activeField;
    setEditingField(null);
    setConfirmedFields((prev) => new Set(prev).add(field));
  }

  function beginEdit(field: TField) {
    const idx = fieldOrder.indexOf(field);
    setEditingField(field);
    setActiveField(field);
    setConfirmedFields((prev) => {
      const next = new Set<TField>();
      for (const f of prev) {
        if (fieldOrder.indexOf(f) < idx) next.add(f);
      }
      return next;
    });
    setSkippedFields((prev) => {
      const next = new Set<TField>();
      for (const f of prev) {
        if (fieldOrder.indexOf(f) < idx) next.add(f);
      }
      return next;
    });
  }

  function skipField(field: TField) {
    setEditingField(null);
    setSkippedFields((prev) => new Set(prev).add(field));
  }

  function resetFrom(field: TField) {
    beginEdit(field);
  }

  function resetAll() {
    setConfirmedFields(new Set());
    setSkippedFields(new Set());
    setActiveField(initialField);
    setEditingField(null);
  }

  return {
    activeField,
    confirmedFields,
    skippedFields,
    beginEdit,
    finishSelection,
    skipField,
    resetFrom,
    resetAll,
  };
}
