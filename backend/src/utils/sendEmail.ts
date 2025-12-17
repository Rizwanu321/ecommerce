// backend/src/utils/sendEmail.ts
import nodemailer from "nodemailer";
import Mail from "nodemailer/lib/mailer";
import SMTPTransport from "nodemailer/lib/smtp-transport";

interface EmailOptions {
  email: string;
  subject: string;
  template: string;
  data: any;
}

// Create transporter with better error handling
const createTransporter = ():
  | Mail
  | { sendMail: (options: any) => Promise<SMTPTransport.SentMessageInfo> } => {
  // For development - use Ethereal Email
  if (process.env.NODE_ENV === "development" && process.env.ETHEREAL_USER) {
    return nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      auth: {
        user: process.env.ETHEREAL_USER,
        pass: process.env.ETHEREAL_PASS,
      },
    });
  }

  // For production - use Gmail with app password
  if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD, // Must be an app-specific password
      },
    });
  }

  // Fallback - console transport
  console.warn(
    "No email configuration found. Emails will be logged to console."
  );
  return {
    sendMail: async (options: any): Promise<SMTPTransport.SentMessageInfo> => {
      console.log("Email would be sent:", {
        from: options.from,
        to: options.to,
        subject: options.subject,
        preview: options.html?.substring(0, 200) + "...",
      });

      // Return a mock SentMessageInfo object
      return {
        messageId: `console-${Date.now()}@example.com`,
        envelope: {
          from: options.from || "",
          to: Array.isArray(options.to) ? options.to : [options.to],
        },
        accepted: Array.isArray(options.to) ? options.to : [options.to],
        rejected: [],
        pending: [],
        response: "250 Message logged to console",
      } as SMTPTransport.SentMessageInfo;
    },
  };
};

export const sendEmail = async (
  options: EmailOptions
): Promise<SMTPTransport.SentMessageInfo | null> => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"${process.env.FROM_NAME || "Your Store"}" <${
      process.env.SMTP_EMAIL || "noreply@example.com"
    }>`,
    to: options.email,
    subject: options.subject,
    html: getEmailTemplate(options.template, options.data),
  };

  try {
    const info = await transporter.sendMail(mailOptions);

    // Log preview URL when using Ethereal (development)
    if (process.env.NODE_ENV === "development") {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log("Preview URL:", previewUrl);
      }
    }

    return info;
  } catch (error: any) {
    console.error("Email send error:", error);

    // Don't throw in production - log and continue
    if (process.env.NODE_ENV === "production") {
      // Log to error tracking service (e.g., Sentry)
      return null;
    }

    throw new Error("Failed to send email");
  }
};

const getEmailTemplate = (template: string, data: any): string => {
  const templates: Record<string, (data: any) => string> = {
    verifyEmail: (data) => `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .button { 
            display: inline-block; 
            background-color: #4F46E5; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px;
            margin: 20px 0;
          }
          .header { background-color: #f8f9fa; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome ${data.name}!</h1>
          </div>
          <p>Thank you for registering with us. Please verify your email address to complete your registration.</p>
          <p>Click the button below to verify your email:</p>
          <a href="${data.verifyUrl}" class="button">Verify Email</a>
          <p>Or copy and paste this link in your browser:</p>
          <p>${data.verifyUrl}</p>
          <p>This link will expire in 24 hours.</p>
          <hr>
          <p style="font-size: 12px; color: #666;">If you didn't create an account, please ignore this email.</p>
        </div>
      </body>
      </html>
    `,
    resetPassword: (data) => `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .button { 
            display: inline-block; 
            background-color: #4F46E5; 
            color: white; 
            padding: 12px 24px; 
            text-decoration: none; 
            border-radius: 5px;
            margin: 20px 0;
          }
          .header { background-color: #f8f9fa; padding: 20px; text-align: center; }
          .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 10px; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <p>Hi ${data.name},</p>
          <p>You requested to reset your password. Click the button below to reset it:</p>
          <a href="${data.resetUrl}" class="button">Reset Password</a>
          <p>Or copy and paste this link in your browser:</p>
          <p>${data.resetUrl}</p>
          <div class="warning">
            <p><strong>⚠️ This link will expire in 10 minutes.</strong></p>
          </div>
          <p>If you didn't request this, please ignore this email and your password will remain unchanged.</p>
        </div>
      </body>
      </html>
    `,
    orderConfirmation: (data) => `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background-color: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
          .order-item { 
            background: white; 
            border: 1px solid #e5e7eb; 
            padding: 15px; 
            margin: 10px 0; 
            border-radius: 8px;
            display: flex;
            justify-content: space-between;
          }
          .total { 
            font-size: 24px; 
            font-weight: bold; 
            color: #4F46E5; 
            text-align: right;
            margin-top: 20px;
            padding: 20px;
            background: white;
            border-radius: 8px;
          }
          .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Order Confirmed! 🎉</h1>
          </div>
          <div class="content">
            <p>Hi ${data.name},</p>
            <p>Thank you for your order! We're excited to get your items on their way to you.</p>
            <p><strong>Order Number:</strong> ${data.orderNumber}</p>
            
            <h2>Order Summary:</h2>
            ${data.orderItems
              .map(
                (item: any) => `
              <div class="order-item">
                <div>
                  <strong>${item.name}</strong><br>
                  Quantity: ${item.quantity}
                  ${
                    item.variant
                      ? `<br>Variant: ${Object.entries(item.variant)
                          .filter(([k, v]) => v)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(", ")}`
                      : ""
                  }
                </div>
                <div>$${(item.quantity * item.price).toFixed(2)}</div>
              </div>
            `
              )
              .join("")}
            
            <div class="total">Total: $${data.totalPrice}</div>
            
            <p>We'll send you tracking information once your order ships.</p>
          </div>
          <div class="footer">
            <p>If you have any questions, please don't hesitate to contact us.</p>
            <p>&copy; ${new Date().getFullYear()} ${
      process.env.FROM_NAME || "Your Store"
    }. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
    orderStatusUpdate: (data) => `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f8f9fa; padding: 20px; text-align: center; }
          .status { 
            display: inline-block; 
            background-color: #4F46E5; 
            color: white; 
            padding: 8px 16px; 
            border-radius: 20px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Order Status Update</h1>
          </div>
          <p>Hi ${data.name},</p>
          <p>Your order #${
            data.orderNumber
          } status has been updated to: <span class="status">${
      data.status
    }</span></p>
          ${
            data.trackingNumber
              ? `
            <p><strong>Tracking Information:</strong></p>
            <p>Tracking Number: ${data.trackingNumber}</p>
            <p>You can track your package using this number on the carrier's website.</p>
          `
              : ""
          }
        </div>
      </body>
      </html>
    `,
  };

  return templates[template] ? templates[template](data) : "";
};
