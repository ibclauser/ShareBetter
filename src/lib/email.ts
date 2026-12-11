/** True only when a real provider will deliver the code. Otherwise password sign-in is the path. */
export function emailCodesEnabled(): boolean {
  const provider = (process.env.EMAIL_PROVIDER || "").trim().toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  return provider === "resend" && apiKey !== "";
}

type Delivery = {
  sent: boolean;
  logged: boolean;
};

/**
 * EMAIL_PROVIDER=resend sends through Resend when RESEND_API_KEY is set.
 * Anything else (including unset) logs the code. Development always logs it
 * as well, so a local phone test does not need a paid inbox.
 */
export async function deliverLoginCode(input: {
  email: string;
  code: string;
  link: string;
}): Promise<Delivery> {
  const provider = (process.env.EMAIL_PROVIDER || "log").trim().toLowerCase();
  const dev = process.env.NODE_ENV !== "production";
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const useResend = provider === "resend" && apiKey !== "";

  if (dev || !useResend) {
    console.log(
      `[ShareBetter] login code for ${input.email}: ${input.code}\n${input.link}`,
    );
  }

  if (!useResend) {
    if (provider === "resend" && apiKey === "") {
      console.warn("[ShareBetter] EMAIL_PROVIDER=resend but RESEND_API_KEY is empty. Logged the code instead.");
    }
    return { sent: false, logged: true };
  }

  const from = process.env.EMAIL_FROM?.trim() || "ShareBetter <onboarding@resend.dev>";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: "Your ShareBetter sign-in code",
        text: [
          `Your ShareBetter code is ${input.code}`,
          "",
          "Or open this link:",
          input.link,
          "",
          "The code expires in 15 minutes.",
        ].join("\n"),
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Resend ${response.status}: ${detail.slice(0, 300)}`);
    }
    return { sent: true, logged: dev };
  } catch (error) {
    console.error("[ShareBetter] email send failed", error);
    if (!dev) {
      console.log(
        `[ShareBetter] login code for ${input.email}: ${input.code}\n${input.link}`,
      );
    }
    return { sent: false, logged: true };
  }
}
