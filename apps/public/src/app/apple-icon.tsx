import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Apple touch icon — same mark as `icon.svg`. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#101828',
          borderRadius: 40,
        }}
      >
        <svg width="140" height="140" viewBox="0 0 32 32" fill="none">
          <path
            d="M4.25 21.7v-2.56c0-.87.38-1.7 1.04-2.27l2.2-1.9 2.06-4.1c.36-.72 1.1-1.17 1.9-1.17h9.1c.8 0 1.54.45 1.9 1.17l2.06 4.1 2.2 1.9c.66.57 1.04 1.4 1.04 2.27v2.56H4.25Z"
            fill="#F8FAFC"
          />
          <path d="M10.3 14.54 11.8 11.7h8.4l1.5 2.84H10.3Z" fill="#253041" />
          <path
            d="M7.15 18.72c2.72.87 5.99 1.3 8.85 1.3s6.13-.43 8.85-1.3"
            stroke="#F97316"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
