import nodemailer from 'nodemailer';
export async function sendConfirmation(reg, event, ticket) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!SMTP_HOST) return console.log('SMTP not configured; email skipped for', reg.regId);
  const mailer = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), auth: { user: SMTP_USER, pass: SMTP_PASS } });
  await mailer.sendMail({ from: MAIL_FROM || SMTP_USER, to: reg.email, subject: `Registration confirmed: ${event.name}`,
    text: `Hello ${reg.name},\n\nYou are registered for ${event.name}.\nID: ${reg.regId}\nTicket: ${ticket.name}\nDate: ${event.date.toDateString()} ${event.startTime}\nVenue: ${event.venue}` });
}
