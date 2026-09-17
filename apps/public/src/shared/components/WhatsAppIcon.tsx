export function WhatsAppIcon() {
  // No margin on the icon itself — both call sites already put it in a flex
  // row with its own gap-2 next to the "WhatsApp" label; the icon's own
  // mr-2 used to stack on top of that gap, so the icon sat closer to the
  // button's left edge than to its own label on the right (asymmetric, and
  // visually off-center within the icon-only compact contact bar).
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none">
      <path d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.3-4.1A8 8 0 1 1 20 11.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.1 7.7c.3-.4.7-.3.9 0l1 1.8c.2.3.1.6-.1.8l-.6.6c.8 1.6 2 2.7 3.7 3.4l.6-.8c.2-.3.5-.3.8-.2l1.9.9c.3.2.4.5.3.8-.3 1.2-1.2 1.8-2.4 1.8-3.6-.2-7.1-3.2-7.6-6.8-.1-.9.4-1.8 1.5-2.3Z" fill="currentColor" />
    </svg>
  );
}

