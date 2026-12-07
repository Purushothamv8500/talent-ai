import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('c:/Users/rohit/Desktop/talent-ai/.env') });

const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = Number(process.env.SMTP_PORT) || 587;
const smtpUser = process.env.SMTP_USER || 'careers.synapseai@gmail.com';
const smtpPass = process.env.SMTP_PASS;

console.log('Testing SMTP with credentials:');
console.log('Host:', smtpHost);
console.log('Port:', smtpPort);
console.log('User:', smtpUser);
console.log('Pass:', smtpPass ? '****' : '(none)');

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: false,
  auth: {
    user: smtpUser,
    pass: smtpPass
  }
});

async function main() {
  try {
    const info = await transporter.sendMail({
      from: `"TalentAI Test" <${smtpUser}>`,
      to: smtpUser,
      subject: 'Test Email from TalentAI',
      text: 'If you receive this, SMTP is working perfectly!'
    });
    console.log('SMTP Send Success!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('SMTP Send Failed:', error);
  }
}

main();
