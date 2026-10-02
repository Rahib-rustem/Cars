interface Props {
  name: string;
  size?: number;
  className?: string;
}

/** First-letter initial avatar — private sellers have no profile photo field today
 * (unlike DealerLogo, which has a real uploaded image to fall back from). */
export function SellerAvatar({ name, size = 36, className = '' }: Props) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gray-800 font-bold text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initial}
    </span>
  );
}
