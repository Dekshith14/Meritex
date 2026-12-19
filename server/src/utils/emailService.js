import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const smtpPort = Number(process.env.SMTP_PORT) || 587;
const smtpFrom = process.env.SMTP_FROM || process.env.SMTP_USER;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: smtpPort,
  secure: smtpPort === 465,
  requireTLS: smtpPort !== 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  tls: { rejectUnauthorized: false }
});

const wrapMeritexEmail = (heading, bodyHtml, footerNote) => `
  <div style="background-color: #F7FAF8; padding: 32px 16px; font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #101B17;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #DFE9E2; border-radius: 12px; overflow: hidden;">
      <div style="height: 4px; background-color: #B9F5D0; width: 100%;"></div>
      <div style="padding: 28px 32px 20px 32px; border-bottom: 1px solid #EFF5F1;">
        <div style="display: inline-block; background-color: #B9F5D0; color: #101B17; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 4px 10px; border-radius: 9999px; margin-bottom: 12px;">
          Meritex
        </div>
        <h2 style="color: #101B17; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em;">${heading}</h2>
      </div>
      <div style="padding: 24px 32px; font-size: 15px; line-height: 1.6; color: #101B17;">
        ${bodyHtml}
      </div>
      <div style="padding: 16px 32px 24px 32px; border-top: 1px solid #EFF5F1; background-color: #F7FAF8;">
        <p style="font-size: 12px; color: #53645B; margin: 0; text-align: center;">${footerNote}</p>
      </div>
    </div>
  </div>
`;

export const sendVerificationEmail = async (email, token) => {
    const verificationLink = `${process.env.FRONTEND_URL}/verify?token=${token}`;

    const mailOptions = {
        from: `"Meritex" <${smtpFrom}>`,
        to: email,
        subject: 'Verify your email - Meritex',
        html: wrapMeritexEmail(
            'Welcome to Meritex',
            `
              <p style="margin-top: 0;">Hello,</p>
              <p>Thank you for signing up for Meritex! To get started, please verify your email address by clicking the button below:</p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${verificationLink}" style="background-color: #101B17; color: #FFFFFF; padding: 12px 26px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">Verify Email Address</a>
              </div>
              <p style="font-size: 13px; color: #53645B;">If the button above doesn't work, copy and paste the following link into your browser:</p>
              <p style="word-break: break-all; font-size: 13px; color: #101B17; background-color: #EFF5F1; padding: 10px 12px; border-radius: 6px; border: 1px solid #DFE9E2;">${verificationLink}</p>
            `,
            'This link will expire in 24 hours. If you did not create a Meritex account, no further action is required.'
        ),
    };

    return transporter.sendMail(mailOptions);
};

export const sendPasswordResetEmail = async (email, token) => {
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    const mailOptions = {
        from: `"Meritex" <${smtpFrom}>`,
        to: email,
        subject: 'Reset your password - Meritex',
        html: wrapMeritexEmail(
            'Reset Your Password',
            `
              <p style="margin-top: 0;">Hello,</p>
              <p>We received a request to reset your Meritex password. Click the button below to choose a new one:</p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${resetLink}" style="background-color: #101B17; color: #FFFFFF; padding: 12px 26px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">Reset Password</a>
              </div>
              <p style="font-size: 13px; color: #53645B;">If the button above doesn't work, copy and paste the following link into your browser:</p>
              <p style="word-break: break-all; font-size: 13px; color: #101B17; background-color: #EFF5F1; padding: 10px 12px; border-radius: 6px; border: 1px solid #DFE9E2;">${resetLink}</p>
            `,
            'This link will expire in 1 hour. If you did not request a password reset, please ignore this email.'
        ),
    };

    return transporter.sendMail(mailOptions);
};

export const sendCredentialsEmail = async (email, temporaryPassword) => {
    const loginLink = `${process.env.FRONTEND_URL}/auth`;

    const mailOptions = {
        from: `"Meritex" <${smtpFrom}>`,
        to: email,
        subject: 'Your Meritex Account Credentials',
        html: wrapMeritexEmail(
            'Welcome to Meritex',
            `
              <p style="margin-top: 0;">Hello,</p>
              <p>An administrator has created an account for you on the Meritex platform.</p>
              <div style="background-color: #EFF5F1; border: 1px solid #DFE9E2; padding: 18px 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Email:</strong> ${email}</p>
                <p style="margin: 10px 0 0 0;"><strong>Temporary Password:</strong> ${temporaryPassword}</p>
              </div>
              <p>You will be required to change this password upon your first sign-in.</p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${loginLink}" style="background-color: #101B17; color: #FFFFFF; padding: 12px 26px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">Sign In to Your Dashboard</a>
              </div>
            `,
            'If you have any questions, please contact your Meritex organization administrator.'
        ),
    };

    return transporter.sendMail(mailOptions);
};

export const sendAssessmentLinkEmail = async (email, assessmentTitle, shareToken) => {
    const assessmentLink = `${process.env.FRONTEND_URL}/test/${shareToken}`;

    const mailOptions = {
        from: `"Meritex" <${smtpFrom}>`,
        to: email,
        subject: `Assessment Invite: ${assessmentTitle} - Meritex`,
        html: wrapMeritexEmail(
            'Meritex Assessment Invitation',
            `
              <p style="margin-top: 0;">Hello,</p>
              <p>You have been invited to take the <strong>${assessmentTitle}</strong> assessment on Meritex.</p>
              <div style="background-color: #EFF5F1; border: 1px solid #DFE9E2; padding: 22px; border-radius: 8px; margin: 24px 0; text-align: center;">
                <p style="margin: 0 0 16px 0; color: #53645B;">Click the button below when you are ready to begin your assessment:</p>
                <a href="${assessmentLink}" style="background-color: #101B17; color: #FFFFFF; padding: 12px 26px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block;">Start Assessment</a>
              </div>
              <p style="font-size: 13px; color: #53645B;">If the button above doesn't work, copy and paste the following link into your browser:</p>
              <p style="word-break: break-all; font-size: 13px; color: #101B17; background-color: #EFF5F1; padding: 10px 12px; border-radius: 6px; border: 1px solid #DFE9E2;">${assessmentLink}</p>
            `,
            'This is an automated message from Meritex. Please do not reply to this email.'
        ),
    };

    return transporter.sendMail(mailOptions);
};
