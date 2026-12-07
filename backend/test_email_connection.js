import 'dotenv/config';
import nodemailer from 'nodemailer';

async function testConnection() {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM;

  console.log(`Testing connection & send to ${smtpHost}:${smtpPort} as ${smtpUser}...`);
  console.log(`Using from address: "${smtpFrom}"`);

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(smtpPort),
    secure: Number(smtpPort) === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  });

  try {
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully!');

    // Let's attempt to send a test email
    const info = await transporter.sendMail({
      from: smtpFrom,
      to: 'vpurushotham018@gmail.com',
      subject: 'Talent AI SMTP Test',
      html: '<p>This is a test email from Talent AI SMTP setup.</p>'
    });
    console.log('✅ Email sent successfully! Message ID:', info.messageId);
  } catch (error) {
    console.error('❌ Email sending failed. Error details:', error);
  }
}

testConnection();
