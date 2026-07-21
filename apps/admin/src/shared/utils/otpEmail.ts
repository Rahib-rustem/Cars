/** OTP phone-signup users get a synthetic "<phone>@otp.placeholder" email — never show it in UI. */
export function isOtpPlaceholderEmail(email: string | null | undefined): boolean {
  return Boolean(email?.endsWith('@otp.placeholder'));
}
