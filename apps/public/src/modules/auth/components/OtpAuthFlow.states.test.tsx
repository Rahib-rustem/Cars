import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import ru from '@cars/shared/i18n/translations/ru';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OtpAuthFlow } from './OtpAuthFlow';

/**
 * Web OTP login form, every state (docs/flows/auth/CASES.md AUTH-WEB-*): phone validation,
 * send loading/success/error, code step, countdown + resend, dev code, verify error/success,
 * double submit, change phone, network failure, az/en/ru.
 */

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/login',
}));

const { sendOtp, verifyOtp } = vi.hoisted(() => ({ sendOtp: vi.fn(), verifyOtp: vi.fn() }));
vi.mock('../services/authApi', () => ({ authApi: { sendOtp, verifyOtp } }));

type Dict = typeof az;
const AZ = az; // error.* codes are merged into each locale dictionary

function wrapperFor(dictionary: Dict, locale: 'az' | 'en' | 'ru' = 'az') {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <I18nProvider initialDictionary={dictionary} initialLocale={locale}>{children}</I18nProvider>;
  };
}

function apiError(status: number, code?: string) {
  return Object.assign(new Error(String(status)), {
    isAxiosError: true,
    response: { status, data: code ? { status, code } : undefined },
  });
}

function networkError() {
  return Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' });
}

const PHONE_INPUT = () => screen.getByLabelText(az['auth.phone']);
const SEND = () => screen.getByRole('button', { name: az['auth.otp.send'] });
const CONFIRM = () => screen.getByRole('button', { name: az['auth.otp.confirm'] });

function digitBoxes(): HTMLInputElement[] {
  return Array.from(document.querySelectorAll('input[inputmode="numeric"]')) as HTMLInputElement[];
}

function typeCode(code: string) {
  fireEvent.paste(digitBoxes()[0], { clipboardData: { getData: () => code } });
}

async function goToCodeStep(onSuccess = vi.fn()) {
  sendOtp.mockResolvedValueOnce({ data: { message: 'OTP sent' } });
  render(<OtpAuthFlow onSuccess={onSuccess} />, { wrapper: wrapperFor(AZ) });
  fireEvent.change(PHONE_INPUT(), { target: { value: '050 123 45 67' } });
  fireEvent.click(SEND());
  await screen.findByText(az['auth.otp.change.phone']);
  return onSuccess;
}

beforeEach(() => {
  sendOtp.mockReset();
  verifyOtp.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('OtpAuthFlow — phone step', () => {
  it('initial state: phone field, "Kod al" enabled, auto-register note, no error', () => {
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    expect(PHONE_INPUT()).toHaveValue('');
    expect(PHONE_INPUT()).toHaveAttribute('type', 'tel');
    expect(SEND()).toBeEnabled();
    expect(screen.getByText(az['auth.otp.auto.register'])).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('formats while typing and accepts every local spelling of a number', () => {
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    for (const typed of ['+994 50 123 45 67', '0501234567', '501234567', '994501234567']) {
      fireEvent.change(PHONE_INPUT(), { target: { value: typed } });
      expect(PHONE_INPUT()).toHaveValue('050 123 45 67');
    }
  });

  it('an incomplete number shows the reason and never calls the API', () => {
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '050 123' } });
    fireEvent.click(SEND());
    expect(screen.getByText(az['auth.error.phone'])).toBeInTheDocument();
    expect(sendOtp).not.toHaveBeenCalled();
  });

  it('sends the normalised E.164 number', async () => {
    await goToCodeStep();
    expect(sendOtp).toHaveBeenCalledWith({ phone: '+994501234567' });
  });

  it('while sending: field and button are disabled, a second click sends nothing more', async () => {
    let release: (v: unknown) => void = () => {};
    sendOtp.mockReturnValueOnce(new Promise((r) => { release = r; }));
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '0501234567' } });
    const button = SEND();
    fireEvent.click(button);
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(PHONE_INPUT()).toBeDisabled();
    expect(sendOtp).toHaveBeenCalledTimes(1);
    await act(async () => release({ data: {} }));
  });

  it('Enter in the phone field sends', async () => {
    sendOtp.mockResolvedValueOnce({ data: {} });
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '0501234567' } });
    fireEvent.keyDown(PHONE_INPUT(), { key: 'Enter' });
    await screen.findByText(az['auth.otp.change.phone']);
  });

  it.each([
    ['auth.otp_rate_limit', 409],
    ['validation.phone', 400],
    ['service.sms_unavailable', 503],
  ])('a server rejection (%s) shows its real reason and stays on the phone step', async (code, status) => {
    sendOtp.mockRejectedValueOnce(apiError(status, code));
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '0501234567' } });
    fireEvent.click(SEND());
    const key = code === 'service.sms_unavailable' ? 'error.service.sms_unavailable' : `error.${code}`;
    expect(await screen.findByText((AZ as Record<string, string>)[key])).toBeInTheDocument();
    expect(screen.queryByText(az['auth.otp.change.phone'])).toBeNull();
    expect(SEND()).toBeEnabled();
  });

  it('a network failure on send says the code was not sent', async () => {
    sendOtp.mockRejectedValueOnce(networkError());
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '0501234567' } });
    fireEvent.click(SEND());
    expect(await screen.findByText(az['auth.error.otp.send'])).toBeInTheDocument();
  });
});

describe('OtpAuthFlow — code step', () => {
  it('shows where the code went, a 60 s resend countdown and the confirm button disabled', async () => {
    await goToCodeStep();
    expect(screen.getByText(az['auth.otp.code.sent'].replace('{{phone}}', '050 123 45 67'))).toBeInTheDocument();
    expect(screen.getByText(az['auth.otp.resend.wait'].replace('{{seconds}}', '60'))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['auth.otp.resend'] })).toBeNull();
    expect(CONFIRM()).toBeDisabled();
    expect(digitBoxes()).toHaveLength(6);
  });

  it('after 60 s the resend link appears and sends again to the same number', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await goToCodeStep();
    await act(async () => { vi.advanceTimersByTime(60_000); });
    sendOtp.mockResolvedValueOnce({ data: {} });
    fireEvent.click(screen.getByRole('button', { name: az['auth.otp.resend'] }));
    await waitFor(() => expect(sendOtp).toHaveBeenCalledTimes(2));
    expect(sendOtp).toHaveBeenLastCalledWith({ phone: '+994501234567' });
  });

  it('paste fills all six boxes, digits only, and enables confirm', async () => {
    await goToCodeStep();
    typeCode('12-34 56');
    expect(digitBoxes().map((b) => b.value).join('')).toBe('123456');
    expect(CONFIRM()).toBeEnabled();
  });

  it('a dev backend that echoes the code: banner shown and code pre-filled', async () => {
    sendOtp.mockResolvedValueOnce({ data: { message: 'OTP sent', code: '654321' } });
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(AZ) });
    fireEvent.change(PHONE_INPUT(), { target: { value: '0501234567' } });
    fireEvent.click(SEND());
    expect(await screen.findByText(az['auth.otp.devCode'].replace('{{code}}', '654321'))).toBeInTheDocument();
    expect(digitBoxes().map((b) => b.value).join('')).toBe('654321');
    expect(CONFIRM()).toBeEnabled();
  });

  it('success hands the server response to onSuccess', async () => {
    const onSuccess = await goToCodeStep();
    const response = { userId: 7, role: 'BUYER', phone: '+994501234567' };
    verifyOtp.mockResolvedValueOnce({ data: response });
    typeCode('123456');
    fireEvent.click(CONFIRM());
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(response));
    expect(verifyOtp).toHaveBeenCalledWith({ phone: '+994501234567', code: '123456' });
  });

  it('a double click on confirm verifies once', async () => {
    await goToCodeStep();
    verifyOtp.mockReturnValue(new Promise(() => {}));
    typeCode('123456');
    const button = CONFIRM();
    fireEvent.click(button);
    fireEvent.click(button);
    expect(verifyOtp).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
  });

  it.each([
    ['auth.otp_invalid'],
    ['auth.otp_expired'],
    ['auth.otp_limit_exceeded'],
    ['auth.account_disabled'],
  ])('a rejected code (%s) shows its real reason, clears the boxes, keeps the code step', async (code) => {
    await goToCodeStep();
    verifyOtp.mockRejectedValueOnce(apiError(401, code));
    typeCode('123456');
    fireEvent.click(CONFIRM());
    expect(await screen.findByText((AZ as Record<string, string>)[`error.${code}`])).toBeInTheDocument();
    expect(digitBoxes().map((b) => b.value).join('')).toBe('');
    expect(screen.getByText(az['auth.otp.change.phone'])).toBeInTheDocument();
  });

  /** 🐞 AUTH-WEB-040: a network failure / timeout on verify falls back to "Kod yanlışdır" — the user
   * is told the code is wrong when it never reached the server, and the boxes are cleared. */
  it('a network failure on verify says it is a connection problem, not a wrong code (🐞 AUTH-WEB-040)', async () => {
    await goToCodeStep();
    verifyOtp.mockRejectedValueOnce(networkError());
    typeCode('123456');
    fireEvent.click(CONFIRM());
    await waitFor(() => expect(screen.queryByRole('button', { name: az['auth.otp.confirm'] })).toBeInTheDocument());
    await waitFor(() => expect(screen.queryByText(az['auth.error.otp.invalid'])).toBeNull());
    expect(await screen.findByText(az['common.error.network'])).toBeInTheDocument();
  });

  it('"change number" returns to the phone step with the number kept', async () => {
    await goToCodeStep();
    fireEvent.click(screen.getByRole('button', { name: az['auth.otp.change.phone'] }));
    expect(PHONE_INPUT()).toHaveValue('050 123 45 67');
    expect(SEND()).toBeEnabled();
  });
});

describe('OtpAuthFlow — languages', () => {
  it.each([
    ['en', en],
    ['ru', ru],
  ] as const)('%s: labels and buttons come from the %s dictionary', async (locale, dict) => {
    sendOtp.mockResolvedValueOnce({ data: {} });
    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper: wrapperFor(dict as unknown as Dict, locale) });
    expect(screen.getByLabelText(dict['auth.phone'])).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(dict['auth.phone']), { target: { value: '0501234567' } });
    fireEvent.click(screen.getByRole('button', { name: dict['auth.otp.send'] }));
    expect(await screen.findByRole('button', { name: dict['auth.otp.confirm'] })).toBeInTheDocument();
    expect(screen.getByText(dict['auth.otp.change.phone'])).toBeInTheDocument();
  });
});
