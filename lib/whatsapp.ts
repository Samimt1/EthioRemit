export async function sendWhatsAppOtp(to: string, code: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME;
  const language = process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE || "en_US";
  const version = process.env.WHATSAPP_API_VERSION;
  if (!token || !phoneNumberId || !templateName || !version) throw new Error("WhatsApp Cloud API is not configured. Set the WhatsApp environment variables.");
  if (!/^v\d+\.\d+$/.test(version)) throw new Error("WHATSAPP_API_VERSION must look like vXX.X.");

  const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: to.replace("+", ""),
      type: "template",
      template: {
        name: templateName,
        language: { code: language },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          // Meta represents the authentication OTP button as a URL button when sending.
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] }
        ]
      }
    }),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({})) as { error?: { message?: string } };
  if (!response.ok) {
    console.error("WhatsApp Cloud API rejected OTP send", { status: response.status, message: data.error?.message });
    throw new Error("WhatsApp could not send the verification code. Check your approved template and Meta configuration.");
  }
}
