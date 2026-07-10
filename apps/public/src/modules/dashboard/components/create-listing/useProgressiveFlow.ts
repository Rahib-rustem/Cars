import { useEffect, useRef, useState } from 'react';

const CELEBRATE_MS = 420;

export function useProgressiveFlow<TField extends string>(
  fieldOrder: readonly TField[],
  initialField: TField,
) {
  const [activeField, setActiveField] = useState<TField | 'complete'>(initialField);
  const [confirmedFields, setConfirmedFields] = useState<Set<TField>>(new Set());
  const [skippedFields, setSkippedFields] = useState<Set<TField>>(new Set());
  const [editingField, setEditingField] = useState<TField | null>(null);
  const [celebrating, setCelebrating] = useState<TField | null>(null);
  const [lastConfirmed, setLastConfirmed] = useState<TField | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function resolveNext(confirmed: Set<TField>, skipped: Set<TField>): TField | 'complete' {
    for (const field of fieldOrder) {
      if (skipped.has(field)) continue;
      if (!confirmed.has(field)) return field;
    }
    return 'complete';
  }

  useEffect(() => {
    if (editingField || celebrating) return;
    setActiveField(resolveNext(confirmedFields, skippedFields));
  }, [confirmedFields, skippedFields, editingField, celebrating, fieldOrder]);

  function confirmField(field: TField) {
    setConfirmedFields((prev) => new Set(prev).add(field));
    setLastConfirmed(field);
    setCelebrating(null);
  }

  function finishSelection() {
    if (activeField === 'complete' || celebrating) return;
    const field = activeField;
    setEditingField(null);
    setCelebrating(field);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => confirmField(field), CELEBRATE_MS);
  }

  function beginEdit(field: TField) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCelebrating(null);
    setEditingField(field);
    setActiveField(field);
    setSkippedFields((prev) => {
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  }

  function skipField(field: TField) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCelebrating(null);
    setEditingField(null);
    setSkippedFields((prev) => new Set(prev).add(field));
  }

  function resetFrom(field: TField) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCelebrating(null);
    const idx = fieldOrder.indexOf(field);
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
    setActiveField(field);
    setEditingField(null);
  }

  function resetAll() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCelebrating(null);
    setConfirmedFields(new Set());
    setSkippedFields(new Set());
    setActiveField(initialField);
    setEditingField(null);
    setLastConfirmed(null);
  }

  return {
    activeField,
    confirmedFields,
    skippedFields,
    celebrating,
    lastConfirmed,
    beginEdit,
    finishSelection,
    skipField,
    resetFrom,
    resetAll,
  };
}
