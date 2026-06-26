import axios from 'axios';

export function whatsappConfigured() {
  return !!process.env.WHATSAPP_TOKEN && !!process.env.WHATSAPP_PHONE_NUMBER_ID;
}

// Sends a text message via the WhatsApp Business Cloud API.
export async function sendWhatsApp(to, body) {
  if (!whatsappConfigured()) throw new Error('WhatsApp not configured. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to server/.env');
  const url = `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const { data } = await axios.post(
    url,
    { messaging_product: 'whatsapp', to, type: 'text', text: { body } },
    { headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' } }
  );
  return data;
}
