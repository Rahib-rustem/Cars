import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Alert } from './Alert';

describe('Alert', () => {
  it('takes callers\' own paragraphs without nesting <p> in <p> (hydration error, 2026-11-23)', () => {
    const { container } = render(
      <Alert variant="warning">
        <p>First line</p>
        <p>Second line</p>
      </Alert>,
    );

    expect(container.querySelectorAll('p p')).toHaveLength(0);
    expect(screen.getByRole('status')).toHaveTextContent('First lineSecond line');
  });

  it('keeps the title above the body', () => {
    render(<Alert title="Upload failed">Max 10MB</Alert>);

    expect(screen.getByRole('alert')).toHaveTextContent('Upload failedMax 10MB');
  });
});
