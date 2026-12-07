import { prisma } from '../db.js';

async function main() {
  try {
    const logs = await prisma.emailLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    console.log('\n--- RECENT SENT INVITATIONS AND LOGIN CREDENTIALS ---');
    logs.forEach(log => {
      const email = log.recipientEmail;
      const subject = log.subject;
      const previewUrl = log.previewUrl;
      const body = log.body || '';

      // Try to extract Temporary Password from the body
      let tempPassword = 'N/A (already registered or not in email)';
      const passwordMatch = body.match(/Temporary Password:<\/td>[\s\S]*?monospace[\s\S]*?>([^<]+)</i) || 
                            body.match(/Password:<\/td>[\s\S]*?monospace[\s\S]*?>([^<]+)</i);
      if (passwordMatch) {
        tempPassword = passwordMatch[1].trim();
      }

      // Try to extract Portal Link from the body
      let portalLink = 'http://localhost:5174/candidate-login.html';
      const linkMatch = body.match(/href="([^"]+)"/i);
      if (linkMatch) {
        portalLink = linkMatch[1];
      }

      console.log(`\nEmail to: ${email}`);
      console.log(`Subject:  ${subject}`);
      console.log(`Status:   ${log.status.toUpperCase()}`);
      if (log.status === 'sent' && previewUrl) {
        console.log(`Email Preview Link (Ethereal): ${previewUrl}`);
      } else if (log.errorMessage) {
        console.log(`Error:    ${log.errorMessage}`);
      }
      console.log(`Temp Password: ${tempPassword}`);
      console.log(`Portal Link:   ${portalLink}`);
      console.log('----------------------------------------------------');
    });
  } catch (error) {
    console.error('Error fetching email credentials:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
