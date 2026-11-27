import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RejectApplicationModal } from './BusinessApplicationsView';

describe('RejectApplicationModal', () => {
  it('keeps the reject button disabled until a reason of at least 10 characters is written', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<RejectApplicationModal loading={false} onClose={vi.fn()} onConfirm={onConfirm} />);

    const rejectButton = screen.getByRole('button', { name: 'Rədd et' });
    const textarea = screen.getByLabelText(/İmtina səbəbi/);

    expect(rejectButton).toBeDisabled();

    await user.type(textarea, 'qısa');
    expect(rejectButton).toBeDisabled();

    await user.type(textarea, ' səbəb burda');
    expect(rejectButton).toBeEnabled();

    await user.click(rejectButton);
    expect(onConfirm).toHaveBeenCalledWith('qısa səbəb burda');
  });

  it('does not allow submitting whitespace-only text as a reason', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<RejectApplicationModal loading={false} onClose={vi.fn()} onConfirm={onConfirm} />);

    await user.type(screen.getByLabelText(/İmtina səbəbi/), '          ');

    expect(screen.getByRole('button', { name: 'Rədd et' })).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('calls onClose, not onConfirm, when the close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(<RejectApplicationModal loading={false} onClose={onClose} onConfirm={onConfirm} />);

    await user.click(screen.getByRole('button', { name: 'Bağla' }));

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
