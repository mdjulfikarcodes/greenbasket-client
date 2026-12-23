import nodemailer from "nodemailer";

const DEFAULT_SMTP_PORT = 587;
const RESET_EMAIL_SUBJECT = "Reset your GreenBasket password";

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

let hasWarnedMissingConfig = false;

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function warnMissingConfig(): void {
  if (hasWarnedMissingConfig) {
    return;
  }

  hasWarnedMissingConfig = true;
  console.error(
    "[auth] Password reset email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_FROM, and SMTP_USER/SMTP_PASS when your SMTP provider requires authentication.",
  );
}

function readSmtpConfig(): SmtpConfig | null {
  const host = readEnv("SMTP_HOST");
  const from = readEnv("SMTP_FROM");

  if (!host || !from) {
    return null;
  }

  const rawPort = readEnv("SMTP_PORT");
  let port = DEFAULT_SMTP_PORT;

  if (rawPort) {
    const parsedPort = Number(rawPort);

    if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
      console.error(
        "[auth] SMTP_PORT must be an integer between 1 and 65535. Password reset emails are disabled.",
      );
      return null;
    }

    port = parsedPort;
  }

  const rawSecure = readEnv("SMTP_SECURE")?.toLowerCase();
  const secure = rawSecure
    ? rawSecure === "true" || rawSecure === "1"
    : port === 465;

  const user = readEnv("SMTP_USER");
  const pass = readEnv("SMTP_PASS");

  if ((user && !pass) || (!user && pass)) {
    console.error(
      "[auth] SMTP_USER and SMTP_PASS must both be set when SMTP authentication is used. Password reset emails are disabled.",
    );
    return null;
  }

  return { host, port, secure, user, pass, from };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

function buildResetEmailText(url: string): string {
  return [
    "Hello,",
    "",
    "We received a request to reset the password for your GreenBasket account.",
    "",
    "Use the link below to choose a new password. This link expires in 1 hour and can be used once:",
    url,
    "",
    "If you did not request a password reset, you can safely ignore this email. Your password will not change.",
    "",
    "GreenBasket",
  ].join("\n");
}

function buildResetEmailHtml(url: string): string {
  const safeUrl = escapeHtml(url);

  return [
    '<div style="font-family: Arial, sans-serif; color: #171717; line-height: 1.6;">',
    "<p>Hello,</p>",
    "<p>We received a request to reset the password for your GreenBasket account.</p>",
    '<p>Use the link below to choose a new password. This link expires in 1 hour and can be used once:</p>',
    `<p><a href="${safeUrl}" style="color: #047857; font-weight: 600;">Reset your GreenBasket password</a></p>`,
    `<p style="word-break: break-all; color: #525252; font-size: 13px;">${safeUrl}</p>`,
    "<p>If you did not request a password reset, you can safely ignore this email. Your password will not change.</p>",
    "<p>GreenBasket</p>",
    "</div>",
  ].join("");
}

/**
 * Sends a Better Auth password-reset email when SMTP is configured. Delivery
 * failures are logged without tokens or credentials and intentionally do not
 * throw so the forgot-password endpoint always returns the same generic
 * response and cannot be used to enumerate registered email addresses.
 */
export async function sendPasswordResetEmail({
  to,
  url,
}: {
  to: string;
  url: string;
}): Promise<boolean> {
  const config = readSmtpConfig();

  if (!config) {
    warnMissingConfig();
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    ...(config.user && config.pass
      ? { auth: { user: config.user, pass: config.pass } }
      : {}),
  });

  try {
    await transporter.sendMail({
      from: config.from,
      to,
      subject: RESET_EMAIL_SUBJECT,
      text: buildResetEmailText(url),
      html: buildResetEmailHtml(url),
    });
    return true;
  } catch (error) {
    console.error(
      "[auth] Failed to send password reset email. Check SMTP configuration and connectivity.",
      error instanceof Error ? error.name : "UnknownError",
    );
    return false;
  } finally {
    transporter.close();
  }
}
