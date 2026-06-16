const { Resend } = require('resend');

// Initialize Resend with the API key from .env
// We put a dummy fallback so your server doesn't crash before you add the real key
const resend = new Resend(process.env.RESEND_API_KEY || 're_dummy_key_replace_me');

const sendVerificationEmail = async (email, token, origin) => {
  const frontendUrl = origin || process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyLink = `${frontendUrl}/verify-email?token=${token}`;

  try {
    const data = await resend.emails.send({
      from: 'Scholarship System <onboarding@resend.dev>', // Resend's free testing domain
      to: email,
      subject: `[No Reply] Verify your Email Address - ${new Date().toLocaleTimeString()}`,
      html: `
        <div style="font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #0f172a;">Welcome to the Barangay Scholarship Management System</h2>
          <p>Thank you for registering an account. To complete your registration, please verify your email address by clicking the button below:</p>
          <a href="${verifyLink}" style="padding: 12px 24px; background-color: #0ea5e9; color: white; text-decoration: none; border-radius: 6px; display: inline-block; margin: 15px 0; font-weight: 600;">Verify Email</a>
          
          <p style="margin-top: 20px; font-size: 14px; color: #475569;">
            <strong>Important:</strong> This verification link will automatically expire in exactly 24 hours.
          </p>
          
          <p style="margin-top: 15px; font-size: 12px; color: #64748b;">
            If you did not request this account, please ignore this email. Do not share this link with anyone.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">
            &copy; ${new Date().getFullYear()} Barangay Scholarship Management System. All rights reserved.
          </p>
        </div>
      `,
    });
    
    console.log('Resend Email sent successfully:', data);
    return data;
  } catch (error) {
    console.error('Error sending email with Resend:', error);
    throw error;
  }
};

module.exports = {
  sendVerificationEmail
};
