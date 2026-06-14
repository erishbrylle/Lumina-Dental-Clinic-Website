/*
  ============================================================
  FILE: netlify/functions/notify.js
  PROJECT: Lumina by Doctor Angelie
  PURPOSE: Serverless function — sends a Facebook Messenger
           notification to the clinic owner when a booking
           form is submitted.

  Required environment variables (set in Netlify dashboard):
    FB_PAGE_ACCESS_TOKEN  — permanent Page Access Token
    FB_RECIPIENT_PSID     — your Messenger user ID (PSID)
  ============================================================
*/

exports.handler = async function (event) {
  // Only accept POST requests
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { FB_PAGE_ACCESS_TOKEN, FB_RECIPIENT_PSID } = process.env;

  if (!FB_PAGE_ACCESS_TOKEN || !FB_RECIPIENT_PSID) {
    console.error('[notify] Missing FB_PAGE_ACCESS_TOKEN or FB_RECIPIENT_PSID env vars.');
    return { statusCode: 500, body: 'Server configuration error.' };
  }

  // Parse incoming booking data
  let booking;
  try {
    booking = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: 'Invalid JSON body.' };
  }

  const { fullName, phone, email, service, prefDate, prefTime, message } = booking;

  // Format the Messenger notification text
  const lines = [
    'New Booking Request — Lumina by Doctor Angelie',
    '',
    `Name:    ${fullName  || '—'}`,
    `Phone:   ${phone     || '—'}`,
    `Email:   ${email     || '—'}`,
    `Service: ${service   || '—'}`,
    `Date:    ${prefDate  || '—'}`,
    `Time:    ${prefTime  || '—'}`,
    message ? `Note:    ${message}` : null,
  ].filter(line => line !== null).join('\n');

  // Send via Facebook Messenger Send API
  try {
    const fbResponse = await fetch(
      `https://graph.facebook.com/v19.0/me/messages?access_token=${FB_PAGE_ACCESS_TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: { id: FB_RECIPIENT_PSID },
          message:   { text: lines },
        }),
      }
    );

    if (!fbResponse.ok) {
      const errText = await fbResponse.text();
      console.error('[notify] Facebook API error:', errText);
      return { statusCode: 502, body: 'Messenger notification failed.' };
    }

    return { statusCode: 200, body: 'OK' };

  } catch (err) {
    console.error('[notify] Network error:', err);
    return { statusCode: 502, body: 'Network error reaching Facebook.' };
  }
};
