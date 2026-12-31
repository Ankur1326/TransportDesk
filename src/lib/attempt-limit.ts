import AttemptLimitModel from "@/models/AttemptLimit";

export const SIGN_IN_MAX_ATTEMPTS = 5;
export const SIGN_IN_WINDOW_MS = 15 * 60_000;
export const SIGN_UP_MAX_ATTEMPTS = 5;
export const SIGN_UP_WINDOW_MS = 60 * 60_000;

export function requestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function isAttemptLimited(
  scope: "sign-in" | "sign-up",
  key: string,
  now = new Date()
): Promise<boolean> {
  const record = await AttemptLimitModel.findOne({ key, scope }).select("attempts windowEndsAt").lean();
  return Boolean(record && record.windowEndsAt > now && record.attempts >= (
    scope === "sign-in" ? SIGN_IN_MAX_ATTEMPTS : SIGN_UP_MAX_ATTEMPTS
  ));
}

export async function incrementAttempt(
  scope: "sign-in" | "sign-up",
  key: string,
  now = new Date()
): Promise<void> {
  const windowMs = scope === "sign-in" ? SIGN_IN_WINDOW_MS : SIGN_UP_WINDOW_MS;
  await AttemptLimitModel.findOneAndUpdate(
    { key, scope },
    {
      $inc: { attempts: 1 },
      $setOnInsert: { windowEndsAt: new Date(now.getTime() + windowMs) },
    },
    { upsert: true }
  );
}

export async function resetAttempts(scope: "sign-in" | "sign-up", key: string): Promise<void> {
  await AttemptLimitModel.deleteMany({ key, scope });
}
