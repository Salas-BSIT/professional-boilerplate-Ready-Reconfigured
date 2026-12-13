import nodemailer from 'nodemailer';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';
import { InternalError } from '../utils/errors';

const logger = createLogger('EmailService');

// Render's free tier blocks outbound SMTP (ports 25/465/587), so when BREVO_API_KEY
// is set we send through Brevo's HTTPS API (port 443) instead of SMTP.
const useBrevoApi = Boolean(config.email.brevoApiKey);

const transporter = useBrevoApi
    ? null
    : nodemailer.createTransport({
        host: config.email.host,
        port: config.email.port,
        secure: config.email.port === 465,
        auth: {
            user: config.email.user,
            pass: config.email.pass,
        },
        // Fail fast instead of hanging ~30s when the SMTP server is unreachable
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });

if (transporter) {
    // Verify connection on startup
    transporter.verify()
        .then(() => logger.info('Email service connected (SMTP)'))
        .catch((error) => logger.error('Email service connection failed', { error }));
} else {
    logger.info('Email service using Brevo HTTP API');
}

async function sendViaBrevoApi(options: { to: string; subject: string; html: string }) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
            'api-key': config.email.brevoApiKey,
            'content-type': 'application/json',
            accept: 'application/json',
        },
        body: JSON.stringify({
            sender: { name: 'Your App', email: config.email.from },
            to: [{ email: options.to }],
            subject: options.subject,
            htmlContent: options.html,
        }),
        signal: AbortSignal.timeout(15000),
    });

    const body = (await response.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!response.ok) {
        throw new Error(`Brevo API ${response.status}: ${body.message ?? response.statusText}`);
    }
    return { messageId: body.messageId };
}

export class EmailService {
    /**
     * Send verification email
     */
    static async sendVerificationEmail(email: string, token: string) {
        const verificationLink = `${config.frontendUrl}/auth/verify-email?token=${token}`;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .button {
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #007bff;
                        color: white;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                    }
                    .footer { margin-top: 30px; font-size: 12px; color: #666; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h2>Welcome to Our App!</h2>
                    <p>Thank you for registering. Please verify your email address by clicking the button below:</p>

                    <a href="${verificationLink}" class="button">Verify Email Address</a>

                    <p>Or copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; font-size: 12px;">${verificationLink}</p>

                    <p><strong>This link will expire in 24 hours.</strong></p>

                    <p>If you didn't create an account, please ignore this email.</p>

                    <div class="footer">
                        <p>This is an automated message. Please do not reply.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        await this.sendEmail({
            to: email,
            subject: 'Verify Your Email Address',
            html,
            devLink: verificationLink,
        });
    }

    /**
     * Send password reset email
     */
    static async sendPasswordResetEmail(email: string, token: string) {
        const resetLink = `${config.frontendUrl}/auth/reset-password?token=${token}`;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .button {
                        display: inline-block;
                        padding: 12px 24px;
                        background-color: #dc3545;
                        color: white;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                    }
                    .warning {
                        background-color: #fff3cd;
                        border-left: 4px solid #ffc107;
                        padding: 10px;
                        margin: 20px 0;
                    }
                    .footer { margin-top: 30px; font-size: 12px; color: #666; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h2>Password Reset Request</h2>
                    <p>We received a request to reset your password. Click the button below to create a new password:</p>

                    <a href="${resetLink}" class="button">Reset Password</a>

                    <p>Or copy and paste this link into your browser:</p>
                    <p style="word-break: break-all; font-size: 12px;">${resetLink}</p>

                    <div class="warning">
                        <strong>This link will expire in 1 hour.</strong>
                    </div>

                    <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>

                    <div class="footer">
                        <p>This is an automated message. Please do not reply.</p>
                        <p>If you have concerns about your account security, please contact support.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        await this.sendEmail({
            to: email,
            subject: 'Reset Your Password',
            html,
            devLink: resetLink,
        });
    }

    /**
     * Generic email sender
     */
    private static async sendEmail(options: {
        to: string;
        subject: string;
        html: string;
        devLink?: string;
    }) {
        try {
            const info = transporter
                ? await transporter.sendMail({
                    from: `"Your App" <${config.email.from}>`,
                    to: options.to,
                    subject: options.subject,
                    html: options.html,
                })
                : await sendViaBrevoApi(options);

            logger.info('Email sent successfully', {
                to: options.to,
                subject: options.subject,
                messageId: info.messageId,
            });

            // For Ethereal, log the preview URL
            if (transporter && config.email.host === 'smtp.ethereal.email') {
                const previewUrl = nodemailer.getTestMessageUrl(info as nodemailer.SentMessageInfo);
                logger.info('Ethereal preview URL', { previewUrl });
            }

            return info;
        } catch (error) {
            logger.error('Failed to send email', {
                to: options.to,
                subject: options.subject,
                error,
            });

            // Development only: SMTP is unreachable, so print the link to let you keep testing
            if (config.isDev && options.devLink) {
                logger.warn('DEV ONLY - email not sent, use this link instead', {
                    to: options.to,
                    link: options.devLink,
                });
            }

            throw new InternalError('Failed to send email');
        }
    }
}