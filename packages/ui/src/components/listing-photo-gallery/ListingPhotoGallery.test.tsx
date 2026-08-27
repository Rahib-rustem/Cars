import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListingPhotoGallery } from './ListingPhotoGallery';

const PHOTO = {
  id: 1,
  url: 'https://example.com/car.jpg',
  kind: 'image' as const,
  width: 1200,
  height: 800,
};

describe('ListingPhotoGallery hero frame', () => {
  it('does not paint a near-black fill behind the rounded photo corners', () => {
    const { container } = render(
      <ListingPhotoGallery photos={[PHOTO]} alt="2019 BMW 320" />,
    );

    const hero = container.querySelector('.rounded-2xl');
    expect(hero).toBeTruthy();
    expect(hero).toHaveClass('bg-gray-100');
    expect(hero).not.toHaveClass('bg-gray-950');
  });
});
