export async function sendSms(mobile: string, message: string) {
  const key = process.env.FAST2SMS_API_KEY?.trim();
  if (!key) {
    const demoMobiles = (process.env.DEMO_MOBILES ?? "")
      .split(",")
      .map((number) => number.trim())
      .filter(Boolean);
    const demoEnvironment =
      process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview";
    if (
      demoEnvironment &&
      process.env.DEMO_OTP_ENABLED === "true" &&
      demoMobiles.includes(mobile)
    ) {
      return { sent: false, mode: "demo" as const };
    }
    throw new Error("SMS is not configured for this number or deployment.");
  }

  const response = await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: {
      authorization: key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      route: "q",
      message,
      language: "english",
      flash: 0,
      numbers: mobile,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`SMS provider returned HTTP ${response.status}.`);
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("return" in result) || result.return !== true) {
    throw new Error("SMS provider did not accept the message.");
  }
  return { sent: true, mode: "fast2sms" as const };
}
