import nodemailer from 'nodemailer';

export function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function createTransport() {
  if (!isMailConfigured())
    throw new Error('Email is not set up: add SMTP_HOST, SMTP_USER and SMTP_PASS to .env');

  const port = Number(process.env.SMTP_PORT) || 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

export const mailFrom = () => process.env.REPORT_EMAIL_FROM || `Aurum <${process.env.SMTP_USER}>`;

export const mailTo = (accountEmail: string) => process.env.REPORT_EMAIL_TO || accountEmail;
