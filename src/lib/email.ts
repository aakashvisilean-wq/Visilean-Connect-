import emailjs from "@emailjs/browser";

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || "";
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "";
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "";

/** Whether EmailJS is fully configured */
export const isEmailConfigured = !!(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);

/**
 * Send a welcome email to a newly created user.
 * Uses EmailJS (free tier — 200 emails/month, zero backend required).
 *
 * Template variables sent to EmailJS:
 *   {{to_name}}   — recipient's full name
 *   {{to_email}}  — recipient's email address
 *   {{password}}  — initial password
 *   {{role}}      — role display name (e.g. "Sales Executive")
 *   {{app_url}}   — link to VisiLean Connect
 *
 * Returns true on success, false on failure.
 */
export async function sendWelcomeEmail(
  recipientEmail: string,
  recipientName: string,
  password: string,
  roleName: string
): Promise<boolean> {
  if (!isEmailConfigured) {
    console.warn(
      "EmailJS is not configured. Set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY in .env.local"
    );
    return false;
  }

  const appUrl = window.location.origin;

  try {
    await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        to_name: recipientName,
        to_email: recipientEmail,
        password,
        role: roleName,
        app_url: appUrl,
      },
      PUBLIC_KEY
    );
    return true;
  } catch (err) {
    console.error("Failed to send welcome email:", err);
    return false;
  }
}
