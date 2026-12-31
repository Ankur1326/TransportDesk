import nodemailer, {
  type SendMailOptions,
  type SentMessageInfo,
  type Transporter,
} from "nodemailer";

export interface MailOptions {
  to: SendMailOptions["to"];
  subject: string;
  text?: string;
  html?: string;
  cc?: SendMailOptions["cc"];
  bcc?: SendMailOptions["bcc"];
  replyTo?: SendMailOptions["replyTo"];
  attachments?: SendMailOptions["attachments"];
  headers?: SendMailOptions["headers"];
}

const globalMail = globalThis as unknown as {
  __nodemailerTransport?: Transporter;
};

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function createTransport(): Transporter {
  const port = Number(process.env.SMTP_PORT || "587");
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("SMTP_PORT must be a valid port");
  }

  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.toLowerCase() === "true"
    : port === 465;

  return nodemailer.createTransport({
    host: requireEnv("SMTP_HOST"),
    port,
    secure,
    auth: {
      user: requireEnv("SMTP_USER"),
      pass: requireEnv("SMTP_PASS"),
    },
  });
}

function getTransport(): Transporter {
  if (!globalMail.__nodemailerTransport) {
    globalMail.__nodemailerTransport = createTransport();
  }
  return globalMail.__nodemailerTransport;
}

export async function sendMail(options: MailOptions): Promise<SentMessageInfo> {
  if (!options.to) throw new Error("Email recipient is required");
  if (!options.subject.trim()) throw new Error("Email subject is required");
  if (!options.text && !options.html) {
    throw new Error("Email text or HTML content is required");
  }

  const from = process.env.SMTP_FROM?.trim() || requireEnv("SMTP_USER");
  return getTransport().sendMail({
    from,
    ...options,
  });
}
