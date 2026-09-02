import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal footer', () => {
  it('keeps the footer outside the scrollable body', () => {
    render(
      <Modal
        open
        onClose={vi.fn()}
        title="Filters"
        footer={<button type="button">Apply</button>}
      >
        <p>Long body</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const apply = screen.getByRole('button', { name: 'Apply' });
    const scroll = dialog.querySelector('.overflow-y-auto');

    expect(scroll).not.toBeNull();
    expect(scroll?.contains(apply)).toBe(false);
    expect(dialog.contains(apply)).toBe(true);
  });
});
