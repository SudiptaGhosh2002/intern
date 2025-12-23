import nodemailer from 'nodemailer';
import path from 'path';

// Create reusable transporter object using SMTP transport
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_PORT === '465',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// HTML email templates
export const emailTemplates = {
  verification: (name, url) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
        .header { background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #F9FAFB; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { background: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; }
        .footer { margin-top: 30px; text-align: center; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Email Verification</h1>
        </div>
        <div class="content">
          <h2>Hello ${name},</h2>
          <p>Thank you for registering! Please verify your email address by clicking the button below:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${url}" class="button">Verify Email Address</a>
          </p>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="background: #E5E7EB; padding: 10px; border-radius: 4px; word-break: break-all;">
            ${url}
          </p>
          <p>This verification link will expire in 24 hours.</p>
          <p>If you didn't create an account, you can safely ignore this email.</p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MERN Auth Dashboard. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  passwordReset: (name, url) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
        .header { background: #DC2626; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #F9FAFB; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { background: #DC2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; }
        .footer { margin-top: 30px; text-align: center; color: #6B7280; font-size: 12px; }
        .warning { background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 10px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Reset Request</h1>
        </div>
        <div class="content">
          <h2>Hello ${name},</h2>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${url}" class="button">Reset Password</a>
          </p>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p style="background: #E5E7EB; padding: 10px; border-radius: 4px; word-break: break-all;">
            ${url}
          </p>
          <div class="warning">
            <p><strong>Important:</strong> This password reset link will expire in 10 minutes.</p>
            <p>If you didn't request a password reset, please ignore this email or contact support if you're concerned.</p>
          </div>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MERN Auth Dashboard. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  passwordChanged: (name) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
        .header { background: #10B981; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #F9FAFB; padding: 30px; border-radius: 0 0 8px 8px; }
        .footer { margin-top: 30px; text-align: center; color: #6B7280; font-size: 12px; }
        .info-box { background: #D1FAE5; border: 1px solid #10B981; padding: 15px; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Password Changed Successfully</h1>
        </div>
        <div class="content">
          <h2>Hello ${name},</h2>
          <p>Your password has been changed successfully.</p>
          <div class="info-box">
            <p><strong>Security Notice:</strong></p>
            <ul>
              <li>If you made this change, no further action is required.</li>
              <li>If you did NOT change your password, please contact our support team immediately.</li>
              <li>Consider enabling two-factor authentication for additional security.</li>
            </ul>
          </div>
          <p>For security reasons, if you suspect any unauthorized activity on your account, please:</p>
          <ol>
            <li>Contact our support team immediately</li>
            <li>Check your recent account activity</li>
            <li>Update your security questions</li>
          </ol>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MERN Auth Dashboard. All rights reserved.</p>
          <p>This is an automated message, please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  welcome: (name) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
        .header { background: #8B5CF6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #F9FAFB; padding: 30px; border-radius: 0 0 8px 8px; }
        .features { margin: 20px 0; }
        .feature-item { background: white; padding: 15px; margin: 10px 0; border-radius: 6px; border-left: 4px solid #8B5CF6; }
        .footer { margin-top: 30px; text-align: center; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to MERN Auth Dashboard!</h1>
        </div>
        <div class="content">
          <h2>Hello ${name},</h2>
          <p>Welcome aboard! We're excited to have you join our platform.</p>
          <p>Your account has been successfully verified and you can now access all features:</p>
          
          <div class="features">
            <div class="feature-item">
              <strong>📊 Dashboard Access</strong>
              <p>Access your personalized dashboard based on your role</p>
            </div>
            <div class="feature-item">
              <strong>🔐 Secure Authentication</strong>
              <p>Your account is protected with industry-standard security</p>
            </div>
            <div class="feature-item">
              <strong>👤 Profile Management</strong>
              <p>Update your profile information anytime</p>
            </div>
          </div>
          
          <p>To get started, simply log in to your account and explore the features.</p>
          <p>If you have any questions or need assistance, our support team is here to help.</p>
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} MERN Auth Dashboard. All rights reserved.</p>
          <p>Happy exploring!</p>
        </div>
      </div>
    </body>
    </html>
  `
};

// Send email function
export const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
      console.log('📧 Email would be sent to:', options.email);
  console.log('📧 Subject:', options.subject);
  console.log('📧 Message:', options.message);
 return { success: true, simulated: true };
    // Determine email type and get appropriate template
    let html;
    let subject = options.subject;
    
    if (options.type === 'verification') {
      html = emailTemplates.verification(options.name, options.url);
    } else if (options.type === 'passwordReset') {
      html = emailTemplates.passwordReset(options.name, options.url);
    } else if (options.type === 'passwordChanged') {
      html = emailTemplates.passwordChanged(options.name);
      subject = 'Your Password Has Been Changed';
    } else if (options.type === 'welcome') {
      html = emailTemplates.welcome(options.name);
      subject = 'Welcome to MERN Auth Dashboard!';
    } else {
      // Fallback to plain text
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>${options.subject}</h2>
          <p>${options.message}</p>
          ${options.url ? `<p><a href="${options.url}">Click here</a></p>` : ''}
        </div>
      `;
    }

    const mailOptions = {
      from: `"MERN Auth Dashboard" <${process.env.EMAIL_USER}>`,
      to: options.email,
      subject: subject,
      html: html,
      // Optional text version for email clients that don't support HTML
      text: options.message || options.subject
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Email could not be sent');
  }
};

// Test email connection
export const testEmailConnection = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('Email server is ready to send messages');
    return true;
  } catch (error) {
    console.error('Email server connection failed:', error);
    return false;
  }
};
