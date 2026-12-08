import nodemailer from 'nodemailer';

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
}

// Transportes:
// - smtp: envío real (obligatorio en producción).
// - console: imprime el correo en la consola. Sólo para desarrollo.
// - memory: guarda los correos para las pruebas automatizadas.
type Transport = 'smtp' | 'console' | 'memory';

const globalForMail = globalThis as unknown as { ttlMailOutbox?: OutgoingMail[]; ttlSmtp?: nodemailer.Transporter };
const outbox = (globalForMail.ttlMailOutbox ??= []);

function transport(): Transport {
  if (process.env.NODE_ENV === 'test') return 'memory';
  const configured = process.env.MAIL_TRANSPORT as Transport | undefined;
  return configured ?? (process.env.NODE_ENV === 'production' ? 'smtp' : 'console');
}

function smtp(): nodemailer.Transporter {
  if (!globalForMail.ttlSmtp) {
    const host = process.env.SMTP_HOST;
    if (!host) throw new Error('Falta SMTP_HOST para enviar correos (MAIL_TRANSPORT=smtp).');
    const port = Number(process.env.SMTP_PORT ?? 587);
    globalForMail.ttlSmtp = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return globalForMail.ttlSmtp;
}

export async function sendMail(mail: OutgoingMail): Promise<void> {
  const mode = transport();
  if (mode === 'memory') {
    outbox.push(mail);
    return;
  }
  if (mode === 'console') {
    // Sólo desarrollo: el enlace de recuperación aparece en la consola del servidor.
    console.warn(`[correo de desarrollo] Para: ${mail.to} · ${mail.subject}\n${mail.text}`);
    return;
  }
  await smtp().sendMail({
    from: process.env.MAIL_FROM ?? 'TTL Comunidad <no-responder@ttl.org.ar>',
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
  });
}

// Sólo para pruebas automatizadas.
export function lastMailTo(email: string): OutgoingMail | undefined {
  return [...outbox].reverse().find((mail) => mail.to === email);
}
