import { AXTAR_API_BASE_URL } from "./axtarApi";

export type CustomerProfile = {
  id: number;
  name: string | null;
  last_name: string | null;
  full_name: string | null;
  email: string | null;
  mobile_number: string | null;
  logo: string | null;
  created_at: string | null;
};

export type AuthSession = { token: string; customer: CustomerProfile };

export class AuthError extends Error {
  constructor(message: string, readonly verificationRequired = false) {
    super(message);
  }
}

type AuthResponse = { success?: boolean; message?: unknown; errors?: unknown };
type OtpResponse = AuthResponse & { retry_after?: number };
type AuthPayload = OtpResponse & {
  otp?: OtpResponse;
  data?: { token?: string; verification_required?: boolean; otp?: OtpResponse; retry_after?: number };
};

function authMessage(payload: AuthResponse | null | undefined) {
  const errors = payload?.errors;
  const values = typeof errors === "object" && errors !== null ? Object.values(errors).flat() : [errors];
  const messages = [...values, payload?.message]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()))
    .map((value) => value.trim());
  return [...new Set(messages)].join("\n") || undefined;
}

async function postAuth(
  path: string,
  body: object,
  signal: AbortSignal,
  fallback: string,
  credentials = false,
): Promise<AuthPayload> {
  const response = await fetch(`${AXTAR_API_BASE_URL}auth/${path}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const payload: AuthPayload | null = await response.json().catch(() => null);
  const verificationRequired = credentials && payload?.data?.verification_required === true;
  if (verificationRequired || !response.ok || payload?.success !== true) {
    const nested = payload?.data?.otp ?? payload?.otp;
    const message = authMessage(nested?.success === false ? nested : payload) ?? authMessage(payload);
    throw new AuthError(message ?? (verificationRequired ? "Mobil nömrənizi təsdiqləyin." : fallback), verificationRequired);
  }
  return payload;
}

async function loadSession(payload: AuthPayload, signal: AbortSignal) {
  const token = payload.data?.token;
  if (typeof token !== "string" || !token.trim()) throw new AuthError("Sessiya yaradıla bilmədi.");

  const fallback = "Profil məlumatları yüklənmədi. Yenidən cəhd edin.";
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}profile`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      signal,
    });
    const customer: (CustomerProfile & AuthResponse) | null = await response.json().catch(() => null);
    if (!response.ok || customer?.success !== true || typeof customer.id !== "number") {
      throw new AuthError(authMessage(customer) ?? fallback);
    }
    return { session: { token, customer }, message: authMessage(payload) };
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError(fallback);
  }
}

export async function signIn(phone: string, password: string, signal: AbortSignal) {
  const payload = await postAuth("login", { mobile_number: phone, password }, signal, "Giriş mümkün olmadı. Yenidən cəhd edin.", true);
  return loadSession(payload, signal);
}

export async function verifyRegistration(phone: string, otp: string, signal: AbortSignal) {
  const payload = await postAuth("otp/verify", { mobile_number: phone, otp_code: otp }, signal, "Kod təsdiqlənmədi.");
  return loadSession(payload, signal);
}

function readOtpResult(payload: AuthPayload) {
  const otp = payload.data?.otp ?? payload.otp;
  const seconds = otp?.retry_after ?? payload.data?.retry_after ?? payload.retry_after;
  return {
    message: authMessage(otp) ?? authMessage(payload),
    retryAfter: typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0 ? seconds : undefined,
    failed: otp?.success === false,
  };
}

type Registration = { mobile_number: string; name: string; last_name: string; email: string } & NewPassword;
type NewPassword = { password: string; password_confirmation: string };

export async function registerCustomer(input: Registration, signal: AbortSignal) {
  return readOtpResult(await postAuth("register", input, signal, "Qeydiyyat alınmadı."));
}

export async function sendOtp(phone: string, signal: AbortSignal) {
  const result = readOtpResult(await postAuth("otp/send", { mobile_number: phone }, signal, "Kod göndərilmədi."));
  if (result.failed) throw new AuthError(result.message ?? "Kod göndərilmədi.");
  return result;
}

export async function requestPasswordReset(phone: string, signal: AbortSignal) {
  const result = readOtpResult(await postAuth("forgot-password", { mobile_number: phone }, signal, "Kod göndərilmədi."));
  if (result.failed) throw new AuthError(result.message ?? "Kod göndərilmədi.");
  return result;
}

export async function resetPassword(phone: string, otp: string, fields: NewPassword, signal: AbortSignal) {
  const payload = await postAuth("reset-password", { mobile_number: phone, otp_code: otp, ...fields }, signal, "Şifrə yenilənmədi.");
  return authMessage(payload);
}

export function profileImageUrl(logo: string | null): string | undefined {
  if (!logo?.trim()) return undefined;
  const value = logo.trim();
  if (/^https?:\/\//i.test(value)) return value.replace(/^http:\/\//i, "https://");
  const origin = value.startsWith("/storage/") ? "https://axtar.az" : AXTAR_API_BASE_URL;
  return `${origin.replace(/\/$/, "")}/${value.replace(/^\/+/, "")}`;
}

type ProfileImageFile = { uri: string; name: string; type: string };

export class ProfileImageError extends Error {}

export async function uploadProfileImage(token: string, image: ProfileImageFile | Blob): Promise<string> {
  const body = new FormData();
  // React Native encodes the URI-based file object as a multipart file.
  body.append("image", image as Blob);
  const response = await fetch(`${AXTAR_API_BASE_URL}profile/image`, {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    body,
  });
  const payload: (AuthResponse & { data?: { logo?: string } }) | null = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const fallback = response.status === 413
      ? "Şəkil faylı çox böyükdür."
      : response.status === 401 ? "Sessiya bitib. Yenidən daxil olun." : undefined;
    const message = authMessage(payload) ?? fallback;
    if (message) throw new ProfileImageError(message);
    throw new Error(`Profile image upload failed (${response.status})`);
  }
  const logo = typeof payload?.data?.logo === "string" ? profileImageUrl(payload.data.logo) : undefined;
  if (payload?.success !== true || !logo) throw new Error("Invalid profile image upload response");
  return logo;
}

export type PasswordFields = { current: string; next: string; confirm: string };

export class PasswordUpdateError extends Error {}

export async function updateProfilePassword(token: string, fields: PasswordFields, signal: AbortSignal): Promise<void> {
  const response = await fetch(`${AXTAR_API_BASE_URL}profile/password`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      password: fields.current,
      new_password: fields.next,
      new_password_confirmation: fields.confirm,
    }),
    signal,
  });

  const payload: { success?: boolean; errors?: Record<string, string[]> } | null =
    await response.json().catch(() => null);
  if (response.status === 422) {
    const message = payload?.errors?.password?.[0]
      ?? payload?.errors?.new_password?.[0]
      ?? payload?.errors?.new_password_confirmation?.[0];
    if (message) throw new PasswordUpdateError(message);
  }
  if (!response.ok || (response.status !== 204 && payload?.success !== true)) {
    throw new Error(`Password update failed (${response.status})`);
  }
}
