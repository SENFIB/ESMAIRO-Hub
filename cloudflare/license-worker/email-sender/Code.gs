/**
 * Google Apps Script mail relay for ESMAIRO Hub.
 * Deploy as a web app executing as the owner. Set Script Properties:
 *   MAIL_SHARED_SECRET = same value as the Worker secret
 *   MAIL_TO = the owner's private inbox address
 * The recipient address is kept in Script Properties, not in the app or Worker request.
 */
function doPost(e) {
  try {
    const props = PropertiesService.getScriptProperties();
    const sharedSecret = props.getProperty('MAIL_SHARED_SECRET') || '';
    const recipient = props.getProperty('MAIL_TO') || '';
    if (!sharedSecret || !recipient || !e || !e.postData || !e.postData.contents) return output({ ok: false }, 503);
    const data = JSON.parse(e.postData.contents);
    if (!constantTimeEqual(String(data.secret || ''), sharedSecret)) return output({ ok: false }, 401);
    const email = String(data.email || '').trim().slice(0, 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return output({ ok: false }, 400);
    let subject, body;
    if (data.type === 'purchase') {
      subject = 'درخواست خرید اشتراک ESMAIRO Hub';
      body = 'درخواست خرید اشتراک ESMAIRO Hub\n\nایمیل خریدار: ' + email + '\nپلن درخواستی: ' + String(data.plan || 'ماهانه').slice(0, 32) + '\n\nبرای هماهنگی پرداخت، به ایمیل خریدار پاسخ دهید.';
    } else if (data.type === 'feedback') {
      const message = String(data.message || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, 4000);
      if (message.length < 5) return output({ ok: false }, 400);
      subject = 'بازخورد ESMAIRO Hub';
      body = 'ایمیل کاربر: ' + email + '\nزبان برنامه: ' + String(data.language || '').slice(0, 8) + '\n\nمتن بازخورد:\n' + message;
    } else return output({ ok: false }, 400);
    GmailApp.sendEmail(recipient, subject, body, { replyTo: email, name: 'ESMAIRO Hub' });
    return output({ ok: true }, 200);
  } catch (err) {
    return output({ ok: false }, 500);
  }
}
function constantTimeEqual(a, b) {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function output(value, status) {
  // Apps Script ContentService does not let web apps set arbitrary HTTP status codes.
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
