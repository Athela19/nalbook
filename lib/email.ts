import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

type MailGlobal = typeof globalThis & { __nalbookTransporter?: Transporter };
const globalMail = globalThis as MailGlobal;

function getTransporter() {
  if (globalMail.__nalbookTransporter) return globalMail.__nalbookTransporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !user || !password) {
    throw new Error(
      "Konfigurasi SMTP belum lengkap. Isi SMTP_HOST, SMTP_USER, dan SMTP_PASSWORD.",
    );
  }

  globalMail.__nalbookTransporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass: password },
  });

  return globalMail.__nalbookTransporter;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}) {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM belum diisi.");

  await getTransporter().sendMail({ from, ...input });
}
