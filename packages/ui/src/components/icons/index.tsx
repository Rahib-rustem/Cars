/**
 * Custom SVG icon library — no external icon package dependency.
 * All icons accept standard SVG props + optional `size` shorthand.
 */

import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function icon(path: React.ReactNode, viewBox = '0 0 24 24') {
  return function Icon({ size = 20, width, height, ...props }: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={viewBox}
        width={width ?? size}
        height={height ?? size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {path}
      </svg>
    );
  };
}

// ── Navigation ─────────────────────────────────────────────────────────────
export const ArrowLeftIcon    = icon(<><path d="M19 12H5"/><path d="m12 5-7 7 7 7"/></>);
export const ArrowRightIcon   = icon(<><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></>);
export const ArrowUpIcon      = icon(<><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></>);
export const ArrowDownIcon    = icon(<><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></>);
export const ChevronLeftIcon  = icon(<path d="m15 18-6-6 6-6"/>);
export const ChevronRightIcon = icon(<path d="m9 18 6-6-6-6"/>);
export const ChevronUpIcon    = icon(<path d="m18 15-6-6-6 6"/>);
export const ChevronDownIcon  = icon(<path d="m6 9 6 6 6-6"/>);
export const HomeIcon         = icon(<><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>);

// ── Actions ────────────────────────────────────────────────────────────────
export const SearchIcon    = icon(<><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></>);
export const FilterIcon    = icon(<><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></>);
export const PlusIcon      = icon(<><path d="M12 5v14"/><path d="M5 12h14"/></>);
export const ChatBubbleIcon = icon(<><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>);
export const XIcon         = icon(<><path d="M18 6 6 18"/><path d="m6 6 12 12"/></>);
export const CheckIcon     = icon(<path d="M20 6 9 17l-5-5"/>);
export const EditIcon      = icon(<><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>);
export const TrashIcon     = icon(<><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>);
export const ShareIcon     = icon(<><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></>);
export const ExpandIcon    = icon(<><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></>);
export const LinkIcon = icon(<><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></>);
export const UploadIcon    = icon(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></>);
export const DownloadIcon  = icon(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></>);
export const RefreshIcon   = icon(<><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.62"/></>);
export const CopyIcon      = icon(<><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></>);
export const SendIcon      = icon(<><line x1="22" x2="11" y1="2" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>);

// ── Auth & User ────────────────────────────────────────────────────────────
export const UserIcon      = icon(<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>);
export const UsersIcon     = icon(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>);
export const LoginIcon     = icon(<><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/></>);
export const LogoutIcon    = icon(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></>);
export const LockIcon      = icon(<><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>);
export const UnlockIcon    = icon(<><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></>);
export const EyeIcon       = icon(<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>);
export const EyeOffIcon    = icon(<><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" x2="23" y1="1" y2="23"/></>);

// ── Car specific ────────────────────────────────────────────────────────────
export const CarIcon         = icon(<><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9a2 2 0 0 1-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></>);
export const GaugeIcon       = icon(<><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></>);
export const FuelIcon        = icon(<><line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></>);
export const GearIcon        = icon(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>);
export const CalendarIcon    = icon(<><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></>);

/**
 * Listing photo-angle icons — proprietary stroke+fill marks for media slots.
 * viewBox 48×32 keeps proportions readable at ~40–48px slot size.
 */
function carAngleIcon(children: React.ReactNode) {
  return function CarAngleIcon({ size = 44, width, height, className, ...props }: IconProps) {
    const w = width ?? size;
    const h = height ?? Math.round(Number(w) * (32 / 48));
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 32"
        width={w}
        height={h}
        fill="none"
        aria-hidden="true"
        className={className}
        {...props}
      >
        {children}
      </svg>
    );
  };
}

/** Front view — windshield, grille, headlights, wheels */
export const CarFrontIcon = carAngleIcon(
  <>
    <path
      d="M10 20c1.2-4.5 5.5-7.5 10.2-9.2L24 8l3.8 2.8C32.5 12.5 36.8 15.5 38 20v3.5c0 1.1-.9 2-2 2H12c-1.1 0-2-.9-2-2V20Z"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M16.5 11.2 24 9l7.5 2.2L34 17H14l2.5-5.8Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path d="M15 17.5h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
    <rect x="8.5" y="17.5" width="7" height="4" rx="1.2" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.4" />
    <rect x="32.5" y="17.5" width="7" height="4" rx="1.2" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.4" />
    <rect x="18.5" y="18" width="11" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.4" fill="currentColor" fillOpacity="0.12" />
    <path d="M20 19h8M20 20.2h8" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
    <path d="M12 23.5h24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" opacity="0.5" />
    <circle cx="14.5" cy="26.5" r="3.4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="33.5" cy="26.5" r="3.4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="14.5" cy="26.5" r="1.15" fill="currentColor" />
    <circle cx="33.5" cy="26.5" r="1.15" fill="currentColor" />
  </>,
);

/** Rear view — rear glass, taillights, bumper, wheels */
export const CarRearIcon = carAngleIcon(
  <>
    <path
      d="M10 19.5c1-4 5-7 9.5-8.5L24 8.5l4.5 2.5C33 12.5 37 15.5 38 19.5v4c0 1.1-.9 2-2 2H12c-1.1 0-2-.9-2-2v-4Z"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M16 11.5 24 9.5l8 2L34.5 17h-21L16 11.5Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <rect x="9" y="17" width="8.5" height="3.6" rx="1" fill="currentColor" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.4" />
    <rect x="30.5" y="17" width="8.5" height="3.6" rx="1" fill="currentColor" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.4" />
    <rect x="19.5" y="17.5" width="9" height="2.6" rx="0.7" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.3" />
    <path d="M12 22.5h24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" opacity="0.5" />
    <rect x="20" y="21.2" width="8" height="2.4" rx="0.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="14.5" cy="26.5" r="3.4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="33.5" cy="26.5" r="3.4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="14.5" cy="26.5" r="1.15" fill="currentColor" />
    <circle cx="33.5" cy="26.5" r="1.15" fill="currentColor" />
  </>,
);

/** Cabin / dashboard — windshield + steering wheel */
export const CarInteriorIcon = carAngleIcon(
  <>
    <path
      d="M6 24V14.5c0-2.2 1.4-4.2 3.5-5L24 5l14.5 4.5c2.1.8 3.5 2.8 3.5 5V24"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11 13.5 24 8.5l13 5v6.5H11v-6.5Z"
      fill="currentColor"
      fillOpacity="0.12"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M8 22c2.5-3.5 8-5.5 16-5.5s13.5 2 16 5.5"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <rect x="13" y="17.2" width="9" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.2" />
    <rect x="26" y="17.2" width="9" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="20" cy="24.5" r="5.2" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.85" />
    <circle cx="20" cy="24.5" r="1.6" fill="currentColor" />
    <path d="M20 19.8v2.2M20 27v1.6M15.2 24.5h2.2M22.6 24.5h2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </>,
);

/** Side profile */
export const CarSideIcon = carAngleIcon(
  <>
    <path
      d="M5 20c1.5-5 6-8.5 11-10l6-3.5c1.5-.8 3.2-1.2 5-1.2h8c2.2 0 4.2 1 5.5 2.7L43 13c2.2 1.2 3.5 3.5 3.8 6v3.2c0 1-.8 1.8-1.8 1.8H6.8C5.8 24 5 23.2 5 22.2V20Z"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M16 9.5h12c1.8 0 3.4.8 4.5 2.1L35 15.5H13.5l2-4.5c.6-1.3 1.9-2 3.5-2Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M10 17h30" stroke="currentColor" strokeWidth="1.4" opacity="0.4" strokeLinecap="round" />
    <circle cx="14" cy="24.5" r="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="36" cy="24.5" r="3.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="14" cy="24.5" r="1.2" fill="currentColor" />
    <circle cx="36" cy="24.5" r="1.2" fill="currentColor" />
  </>,
);

/** Rear seats */
export const CarRearSeatsIcon = carAngleIcon(
  <>
    <rect
      x="6"
      y="7"
      width="36"
      height="18"
      rx="3"
      fill="currentColor"
      fillOpacity="0.08"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <rect x="10" y="10.5" width="11" height="9" rx="2" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.5" />
    <rect x="27" y="10.5" width="11" height="9" rx="2" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.5" />
    <path d="M14 25.5h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
  </>,
);

// ── Contact ─────────────────────────────────────────────────────────────────
export const PhoneIcon       = icon(<><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.18 2 2 0 0 1 3.6 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.16 6.16l.91-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></>);
export const MailIcon        = icon(<><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></>);
export const LocationIcon    = icon(<><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></>);
export const GlobeIcon       = icon(<><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></>);

// ── Media ──────────────────────────────────────────────────────────────────
export const CameraIcon      = icon(<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></>);
export const VideoIcon       = icon(<><polygon points="23 7 16 12 23 17 23 7"/><rect width="15" height="14" x="1" y="5" rx="2" ry="2"/></>);
export const ImageIcon       = icon(<><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></>);

// ── UI Feedback ────────────────────────────────────────────────────────────
export const BellIcon        = icon(<><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>);
export const HeartIcon       = icon(<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>);
export const StarIcon        = icon(<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>);
export const InfoIcon        = icon(<><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></>);
export const AlertIcon       = icon(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></>);
export const CheckCircleIcon = icon(<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></>);
export const XCircleIcon     = icon(<><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></>);
export const BanIcon         = icon(<><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></>);
export const MenuIcon        = icon(<><line x1="3" x2="21" y1="6" y2="6"/><line x1="3" x2="21" y1="12" y2="12"/><line x1="3" x2="21" y1="18" y2="18"/></>);
export const SparkleIcon     = icon(<><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></>);

// ── Business ───────────────────────────────────────────────────────────────
export const BuildingIcon    = icon(<><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></>);
export const ShieldIcon      = icon(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>);
export const BadgeCheckIcon  = icon(<><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></>);
export const TrendingUpIcon  = icon(<><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></>);
export const BarChartIcon    = icon(<><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></>);
export const DollarIcon      = icon(<><line x1="12" x2="12" y1="1" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></>);
export const ClockIcon       = icon(<><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>);
export const ListIcon        = icon(<><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></>);
export const GridIcon        = icon(<><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></>);
export const SettingsIcon    = icon(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>);
