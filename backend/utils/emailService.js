const nodemailer = require("nodemailer");
const logger = require("./logger");

let customTransport = null;

const PLACEHOLDER_VALUES = new Set([
    "",
    "your_email@gmail.com",
    "your_app_password",
    "noreply@yourcompany.com",
]);

const isPlaceholder = (value) => PLACEHOLDER_VALUES.has(String(value || "").trim());

const getSmtpStatus = () => {
    const host = String(process.env.SMTP_HOST || "").trim();
    const port = Number(process.env.SMTP_PORT || 587);
    const user = String(process.env.SMTP_USER || "").trim();
    const pass = String(process.env.SMTP_PASS || "").trim();
    const fromEmail = String(process.env.FROM_EMAIL || user).trim();

    const missing = [];
    if (!host) missing.push("SMTP_HOST");
    if (!Number.isFinite(port) || port <= 0) missing.push("SMTP_PORT");
    if (isPlaceholder(user)) missing.push("SMTP_USER");
    if (isPlaceholder(pass)) missing.push("SMTP_PASS");
    if (isPlaceholder(fromEmail)) missing.push("FROM_EMAIL");

    return {
        configured: Boolean(customTransport) || missing.length === 0,
        missing,
    };
};

const createTransport = () => {
    if (customTransport) return customTransport;
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === "true" || port === 465;

    return nodemailer.createTransport({
        host: String(process.env.SMTP_HOST || "smtp.gmail.com").trim(),
        port,
        secure,
        auth: {
            user: String(process.env.SMTP_USER || "").trim(),
            pass: String(process.env.SMTP_PASS || "").trim(),
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });
};

const classifySmtpError = (error) => {
    const code = String(error?.code || "");
    const responseCode = Number(error?.responseCode || 0);
    const message = String(error?.message || "");

    if (error?.code && String(error.code).startsWith("SMTP_")) {
        return error;
    }

    if (code === "EAUTH" || responseCode === 535 || /Invalid login|BadCredentials|Username and Password/i.test(message)) {
        return Object.assign(
            new Error("SMTP authentication failed. Verify SMTP_USER and SMTP_PASS on the server (use an App Password for Gmail)."),
            { code: "SMTP_AUTH_FAILED", statusCode: 502 }
        );
    }

    if (["ECONNECTION", "ETIMEDOUT", "ENOTFOUND", "ECONNREFUSED", "ESOCKET"].includes(code)) {
        return Object.assign(
            new Error("Could not connect to the SMTP server. Verify SMTP_HOST, SMTP_PORT, and network access."),
            { code: "SMTP_CONNECTION_FAILED", statusCode: 502 }
        );
    }

    if (responseCode >= 500 || code === "EENVELOPE") {
        return Object.assign(
            new Error("The mail server rejected one or more recipients or the sender address."),
            { code: "SMTP_REJECTED", statusCode: 502 }
        );
    }

    return Object.assign(
        new Error("External email delivery failed. Please check SMTP configuration and try again."),
        { code: "SMTP_SEND_FAILED", statusCode: 502 }
    );
};

const setTestTransport = (transport) => {
    customTransport = transport || null;
};

const sendEmail = async ({ to, cc, bcc, replyTo, subject, html, text, attachments }) => {
    const status = getSmtpStatus();
    if (!status.configured) {
        const err = Object.assign(
            new Error(`External email is not configured on the server (missing or placeholder: ${status.missing.join(", ")}).`),
            { code: "SMTP_NOT_CONFIGURED", statusCode: 503 }
        );
        logger.warn(`Email skipped: ${err.code} missing=[${status.missing.join(",")}]`);
        throw err;
    }

    const fromAddress = String(process.env.FROM_EMAIL || process.env.SMTP_USER || "").trim();
    const fromName = String(process.env.FROM_NAME || "Ajit HRMS").replace(/[\r\n"]/g, "").trim() || "Ajit HRMS";

    try {
        const transporter = createTransport();
        const info = await transporter.sendMail({
            from: `"${fromName}" <${fromAddress}>`,
            to,
            ...(cc ? { cc } : {}),
            ...(bcc ? { bcc } : {}),
            ...(replyTo ? { replyTo } : {}),
            subject,
            html,
            text,
            ...(Array.isArray(attachments) && attachments.length ? { attachments } : {}),
        });
        logger.info(`Email processed: messageId=${info.messageId || "n/a"} accepted=${(info.accepted || []).length} rejected=${(info.rejected || []).length}`);
        return {
            messageId: info.messageId || "",
            accepted: Array.isArray(info.accepted) ? info.accepted.map(String) : [],
            rejected: Array.isArray(info.rejected) ? info.rejected.map(String) : [],
            response: String(info.response || ""),
        };
    } catch (error) {
        const classified = classifySmtpError(error);
        logger.error(`Email failed (${classified.code}): ${error.message}`);
        throw classified;
    }
};

module.exports = { sendEmail, getSmtpStatus, setTestTransport };
