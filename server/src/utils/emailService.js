const nodemailer = require('nodemailer');

// Initialize the transporter
let transporter;

const initializeTransporter = async () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    // Use real SMTP if configured
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_PORT == 465, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('Real SMTP email transporter configured.');
  } else {
    // Fallback to fake Ethereal email for development
    console.log('No SMTP credentials found in .env. Creating ethereal test account...');
    let testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Ethereal fake email transporter configured for testing.');
  }
};

initializeTransporter();

const sendVerificationEmail = async (email, token, origin) => {
  if (!transporter) {
    await initializeTransporter();
  }

  const frontendUrl = origin || process.env.FRONTEND_URL || 'http://localhost:5173';
  const verifyLink = `${frontendUrl}/verify-email?token=${token}`;

  const mailOptions = {
    from: process.env.SMTP_USER || '"Scholarship System" <no-reply@scholarship.local>',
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
          Or copy and paste this link securely into your browser:<br>
          <a href="${verifyLink}" style="color: #0ea5e9; word-break: break-all;">${verifyLink}</a>
        </p>
        
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
        
        <p style="font-size: 12px; color: #94a3b8; text-align: justify;">
          If you are not aware of this registration or did not request to create an account, please completely ignore this email. Your email address will be safely removed from our system after 24 hours.
        </p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Verification email sent to:', email);
    
    // If using Ethereal, print the URL to view the email
    if (info.messageId && !process.env.SMTP_HOST) {
      console.log('Preview fake email at:', nodemailer.getTestMessageUrl(info));
    }
    
    return true;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
};

module.exports = {
  sendVerificationEmail,
};
