import { useCallback, useEffect, useRef, useState } from 'react';

export function useProgressiveFlow<TField extends string>(
  fieldOrder: readonly TField[],
  initialField: TField,
) {
  const [activeField, setActiveField] = useState<TField | 'complete'>(initialField);
  const [confirmedFields, setConfirmedFields] = useState<Set<TField>>(new Set());
  const [skippedFields, setSkippedFields] = useState<Set<TField>>(new Set());
  const [editingField, setEditingField] = useState<TField | null>(null);
  const activeFieldRef = useRef(activeField);
  activeFieldRef.current = activeField;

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

  const finishSelection = useCallback(() => {
    const field = activeFieldRef.current;
    if (field === 'complete') return;
    setEditingField(null);
    setConfirmedFields((prev) => {
      if (prev.has(field)) return prev;
      return new Set(prev).add(field);
    });
  }, []);

  const beginEdit = useCallback((field: TField) => {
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
  }, [fieldOrder]);

  const skipField = useCallback((field: TField) => {
    setEditingField(null);
    setSkippedFields((prev) => new Set(prev).add(field));
  }, []);

  const resetFrom = useCallback((field: TField) => {
    beginEdit(field);
  }, [beginEdit]);

  const resetAll = useCallback(() => {
    setConfirmedFields(new Set());
    setSkippedFields(new Set());
    setActiveField(initialField);
    setEditingField(null);
  }, [initialField]);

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
