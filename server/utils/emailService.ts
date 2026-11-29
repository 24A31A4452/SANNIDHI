import nodemailer from 'nodemailer';

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || 'SANNIDHI  Portal <noreply@SANNIDHI .edu>';

let transporter: nodemailer.Transporter | null = null;

if (SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

/**
 * Partially masks an email address for privacy
 * Example: alla.pavithra@pragati.ac.in -> al***@pragati.ac.in
 */
export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email || '';
  const [local, domain] = email.split('@');
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`;
  }
  const prefix = local.substring(0, 2);
  const asterisks = '*'.repeat(Math.min(5, Math.max(3, local.length - 2)));
  return `${prefix}${asterisks}@${domain}`;
}

export interface SendOtpOptions {
  to: string;
  name: string;
  rollNumber: string;
  otp: string;
}

/**
 * Sends a 6-digit OTP verification email for first-time login
 */
export async function sendOtpEmail({ to, name, rollNumber, otp }: SendOtpOptions): Promise<{ success: boolean; simulated: boolean }> {
  const htmlContent = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
      <div style="background: linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">SANNIDHI – Smart Attendance System</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #93C5FD; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Account Verification & Password Setup</p>
      </div>
      
      <div style="padding: 32px 24px; color: #334155; line-height: 1.6;">
        <p style="margin: 0 0 16px 0; font-size: 15px;">Dear <strong>${name}</strong> (${rollNumber}),</p>
        <p style="margin: 0 0 20px 0; font-size: 14px; color: #475569;">
          You are logging into the SANNIDHI – Smart Attendance System (SANNIDHI ) for the first time. To activate your student account and establish your personal password, use the one-time verification code below:
        </p>
        
        <div style="background-color: #F8FAFC; border: 2px dashed #3B82F6; border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0;">
          <span style="font-size: 12px; text-transform: uppercase; font-weight: 700; color: #64748B; letter-spacing: 1px; display: block; margin-bottom: 8px;">Your 6-Digit Verification Code</span>
          <span style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #1E3A8A; font-family: monospace;">${otp}</span>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #DC2626; font-weight: 600;">⏱ Valid for 5 minutes only</p>
        </div>
        
        <div style="background-color: #EFF6FF; border-left: 4px solid #3B82F6; padding: 12px 16px; border-radius: 4px; margin-bottom: 24px;">
          <p style="margin: 0; font-size: 12px; color: #1E40AF;">
            <strong>Security Notice:</strong> Never share this code or your password with anyone. College administrators or staff will never request your OTP.
          </p>
        </div>

        <p style="margin: 0; font-size: 13px; color: #64748B;">
          If you did not initiate this login request, please contact your Academic Department Administrator immediately.
        </p>
      </div>

      <div style="background-color: #F1F5F9; padding: 16px 24px; text-align: center; border-top: 1px solid #E2E8F0; font-size: 11px; color: #64748B;">
        <p style="margin: 0;">© ${new Date().getFullYear()} Pragati Engineering College • SANNIDHI – Smart Attendance System (SANNIDHI )</p>
      </div>
    </div>
  `;

  // Check if real SMTP transporter is configured
  if (transporter) {
    try {
      await transporter.sendMail({
        from: SMTP_FROM,
        to,
        subject: `[SANNIDHI ] ${otp} is your verification code for SANNIDHI  Portal`,
        html: htmlContent,
      });
      console.log(`📧 [EMAIL SENT] Verification OTP sent successfully to: ${to}`);
      return { success: true, simulated: false };
    } catch (err) {
      console.error(`⚠️ [SMTP ERROR] Failed to dispatch via SMTP, falling back to secure console delivery:`, err);
    }
  }

  // Development / Local Simulation Fallback
  console.log(`\n======================================================`);
  console.log(`📧 [SANNIDHI  EMAIL DISPATCH - DEV SIMULATION]`);
  console.log(`To: ${to} (${name} - ${rollNumber})`);
  console.log(`OTP Code: ${otp}`);
  console.log(`Expires: In 5 minutes`);
  console.log(`======================================================\n`);

  return { success: true, simulated: true };
}
