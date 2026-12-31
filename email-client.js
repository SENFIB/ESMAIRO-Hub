// Windows desktop mail: provider tokens never cross the renderer boundary.
// Tokens remain in OS-backed encrypted storage; provider operations stay in the main process.
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');

const REDIRECT = 'http://127.0.0.1:48763/callback';
const PROVIDERS = {
  google: {
    auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token',
    scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',
    identity: 'https://gmail.googleapis.com/gmail/v1/users/me/profile',
    list: 'https://gmail.googleapis.com/gmail/v1/users/me/messages?labelIds=INBOX&maxResults=25',
  },
  microsoft: {
    auth: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scope: 'offline_access User.Read Mail.Read Mail.Send',
    identity: 'https://graph.microsoft.com/v1.0/me?$select=id,mail,userPrincipalName,displayName',
    list: 'https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$top=25&$select=id,subject,from,receivedDateTime,isRead,bodyPreview&$orderby=receivedDateTime%20desc',
  }
};

function authorization(shell, provider, clientId) {
  const verifier = crypto.randomBytes(48).toString('base64url');
  const state = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const url = new URL(provider.auth);
  for (const [key, value] of Object.entries({client_id:clientId, redirect_uri:REDIRECT, response_type:'code', scope:provider.scope, state, code_challenge:challenge, code_challenge_method:'S256', ...(provider === PROVIDERS.google ? {access_type:'offline', prompt:'consent'} : {response_mode:'query'})})) url.searchParams.set(key, value);
  return new Promise((resolve, reject) => {
    let finished = false, timer;
    const server = http.createServer((req, res) => {
      const callback = new URL(req.url, REDIRECT);
      if (req.method !== 'GET' || callback.pathname !== '/callback' || callback.searchParams.get('state') !== state) {
        res.writeHead(400, {'Content-Type':'text/plain', 'Cache-Control':'no-store'}); res.end('Invalid authorization response'); return;
      }
      const code = callback.searchParams.get('code');
      res.writeHead(200, {'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store'});
      res.end('Return to ESMAIRO Hub. You may close this page.');
      if (!code || callback.searchParams.has('error')) finish(new Error('Authorization was denied or interrupted.'));
      else finish(null, {code, verifier});
    });
    function finish(error, result) {
      if (finished) return; finished = true; clearTimeout(timer); server.close();
      error ? reject(error) : resolve(result);
    }
    server.on('error', () => finish(new Error('Cannot start the local sign-in callback. Port 48763 may be in use.')));
    server.listen(48763, '127.0.0.1', () => {
      timer = setTimeout(() => finish(new Error('Sign-in timed out.')), 180000);
      try { Promise.resolve(shell.openExternal(url.toString())).catch(() => finish(new Error('Could not open the system browser.'))); } catch { finish(new Error('Could not open the system browser.')); }
    });
  });
}

function createEmailClient({directory, safeStorage, shell, request = fetch, authorize = authorization}) {
  const file = path.join(directory, 'email-vault.dat');
  let accounts;
  let connecting = false;
  const refreshing = new Map();
  const sending = new Set();
  function requireEncryption() {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure operating-system storage is unavailable.');
  }
  function load() {
    requireEncryption();
    if (accounts) return accounts;
    if (!fs.existsSync(file)) return (accounts = []);
    try {
      const data = JSON.parse(safeStorage.decryptString(fs.readFileSync(file)));
      if (!Array.isArray(data)) throw new Error('invalid');
      return (accounts = data);
    } catch { throw new Error('Could not unlock email storage. Existing data was not changed.'); }
  }
  function persist(next) {
    requireEncryption();
    fs.mkdirSync(directory, {recursive:true});
    const temp = file + '.tmp';
    try {
      fs.writeFileSync(temp, safeStorage.encryptString(JSON.stringify(next)), {mode:0o600});
      fs.renameSync(temp, file);
      accounts = next;
    } catch { try { fs.unlinkSync(temp); } catch {} throw new Error('Could not save email accounts securely.'); }
  }
  async function json(url, opts = {}) {
    let response;
    try { response = await request(url, {...opts, signal: AbortSignal.timeout(20000)}); }
    catch { throw new Error('Network request failed. Check your connection.'); }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error('Authorization expired or access was denied. Reconnect this account.');
      throw new Error('Email provider request failed (HTTP ' + response.status + ').');
    }
    try { return await response.json(); } catch { throw new Error('Invalid response from email provider.'); }
  }
  async function exchange(provider, values) {
    return json(provider.token, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(values).toString()});
  }
  function publicAccount(a) { return {id:a.id, provider:a.provider, email:a.email, name:a.name || a.email}; }
  function find(id) { const a = load().find(x => x.id === id); if (!a) throw new Error('Email account not found.'); return a; }
  async function token(a) {
    if (a.accessToken && a.expiresAt > Date.now() + 60000) return a.accessToken;
    if (refreshing.has(a.id)) return refreshing.get(a.id);
    const promise = (async () => {
      const p = PROVIDERS[a.provider];
      const params = {client_id:a.clientId, refresh_token:a.refreshToken, grant_type:'refresh_token'};
      if (a.clientSecret) params.client_secret = a.clientSecret;
      if (a.provider === 'microsoft') params.scope = p.scope;
      const t = await exchange(p, params);
      if (!t.access_token) throw new Error('The provider did not return an access token.');
      const updated = {...find(a.id), accessToken:t.access_token, refreshToken:t.refresh_token || a.refreshToken, expiresAt:Date.now() + (Number(t.expires_in) || 3600) * 1000};
      persist(load().map(x => x.id === a.id ? updated : x));
      return updated.accessToken;
    })().finally(() => refreshing.delete(a.id));
    refreshing.set(a.id, promise); return promise;
  }
  const withToken = (url, tk) => json(url, {headers:{Authorization:'Bearer ' + tk, Accept:'application/json'}});
  async function inboxWithToken(a, tk) {
    const p = PROVIDERS[a.provider];
    const j = await withToken(p.list, tk);
    if (a.provider === 'microsoft') return (j.value || []).map(m => ({id:String(m.id), accountId:a.id, subject:m.subject || '', from:m.from?.emailAddress?.name || m.from?.emailAddress?.address || '', date:m.receivedDateTime || '', preview:m.bodyPreview || '', unread:!m.isRead}));
    const ids = (j.messages || []).slice(0,25);
    return Promise.all(ids.map(async item => {
      const m = await withToken('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(item.id) + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date', tk);
      const headers = m.payload?.headers || [];
      const header = name => headers.find(h => String(h.name).toLowerCase() === name)?.value || '';
      return {id:String(m.id), accountId:a.id, subject:header('subject'), from:header('from'), date:header('date'), preview:m.snippet || '', unread:(m.labelIds || []).includes('UNREAD')};
    }));
  }
  async function message(id, messageId) {
    if (typeof messageId !== 'string' || !messageId || messageId.length > 1024) throw new Error('Invalid message ID.');
    const a = find(id), tk = await token(a);
    if (a.provider === 'microsoft') {
      const j = await json('https://graph.microsoft.com/v1.0/me/messages/' + encodeURIComponent(messageId) + '?$select=id,subject,from,body,receivedDateTime', {headers:{Authorization:'Bearer ' + tk, Accept:'application/json', Prefer:'outlook.body-content-type="text"'}});
      const isText = String(j.body?.contentType || '').toLowerCase() === 'text';
      return {id:messageId, accountId:id, subject:j.subject || '', from:j.from?.emailAddress?.address || '', date:j.receivedDateTime || '', body:isText ? String(j.body?.content || '').slice(0,500000) : '', unavailable:!isText};
    }
    const j = await withToken('https://gmail.googleapis.com/gmail/v1/users/me/messages/' + encodeURIComponent(messageId) + '?format=full', tk);
    const header = name => (j.payload?.headers || []).find(h => String(h.name).toLowerCase() === name)?.value || '';
    const plainParts = [];
    const visit = part => {
      if (!part || part.filename || part.body?.attachmentId) return;
      if (part.mimeType === 'text/plain' && typeof part.body?.data === 'string' && part.body.data.length <= 1000000) plainParts.push(Buffer.from(part.body.data,'base64url').toString('utf8'));
      for (const child of part.parts || []) visit(child);
    };
    visit(j.payload);
    return {id:messageId, accountId:id, subject:header('subject'), from:header('from'), date:header('date'), body:plainParts.join('\n').slice(0,500000), unavailable:plainParts.length === 0};
  }
  async function send(id, draft) {
    const a = find(id);
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) throw new Error('Invalid message.');
    const {to, subject, body} = draft;
    // Restrict recipient to one ASCII mailbox: no headers, display names or injection.
    if (typeof to !== 'string' || to.length > 254 || !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(to)) throw new Error('Enter one valid recipient email address.');
    if (typeof subject !== 'string' || subject.length > 300 || /[\r\n\x00-\x1f\x7f]/.test(subject)) throw new Error('Invalid subject.');
    if (typeof body !== 'string' || body.length > 100000 || body.includes('\0')) throw new Error('Invalid message body.');
    if (sending.has(id)) throw new Error('Another message is already being sent from this account.');
    sending.add(id);
    try {
    const tk = await token(a);
    let url, payload;
    if (a.provider === 'google') {
      const chunks = []; let chunk = '';
      for (const char of subject) {
        if (Buffer.byteLength(chunk + char, 'utf8') > 30) { chunks.push(chunk); chunk = ''; }
        chunk += char;
      }
      if (chunk) chunks.push(chunk);
      const encodedSubject = chunks.map(c => '=?UTF-8?B?' + Buffer.from(c, 'utf8').toString('base64') + '?=').join('\r\n ');
      const encodedBody = Buffer.from(body, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');
      const raw = ['To: ' + to, 'Subject: ' + encodedSubject, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', encodedBody].join('\r\n');
      url = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
      payload = {raw:Buffer.from(raw, 'utf8').toString('base64url')};
    } else {
      url = 'https://graph.microsoft.com/v1.0/me/sendMail';
      payload = {message:{subject, body:{contentType:'Text',content:body}, toRecipients:[{emailAddress:{address:to}}]}, saveToSentItems:true};
    }
    let response;
    try { response = await request(url, {method:'POST', headers:{Authorization:'Bearer ' + tk, 'Content-Type':'application/json', Accept:'application/json'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(20000)}); }
    catch { throw new Error('Send result is unknown due to a network error. Check Sent before retrying.'); }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error('Sending permission was denied. Reconnect this account and grant mail sending access.');
      if (response.status >= 500) throw new Error('Send result is unknown due to a provider error. Check Sent before retrying.');
      throw new Error('Email provider rejected the message (HTTP ' + response.status + ').');
    }
    if (a.provider === 'google') {
      let result;
      try { result = await response.json(); } catch { throw new Error('Send result is unknown. Check Sent before retrying.'); }
      if (!result || typeof result.id !== 'string' || !result.id) throw new Error('Send result is unknown. Check Sent before retrying.');
    } else if (response.status !== 202) {
      throw new Error('Send result is unknown. Check Sent before retrying.');
    }
    return {accepted:true}; // Provider acceptance does not prove recipient delivery.
    } finally { sending.delete(id); }
  }
  async function connect(providerName, clientId, clientSecret = '') {
    const p = PROVIDERS[providerName];
    if (!p || typeof clientId !== 'string' || !clientId.trim() || clientId.length > 300 || typeof clientSecret !== 'string' || clientSecret.length > 1000) throw new Error('A valid provider and OAuth client ID are required.');
    load();
    if (connecting) throw new Error('Another sign-in is already in progress.');
    connecting = true;
    try {
      const {code, verifier} = await authorize(shell, p, clientId.trim());
      const params = {client_id:clientId.trim(), code, code_verifier:verifier, redirect_uri:REDIRECT, grant_type:'authorization_code'};
      if (clientSecret) params.client_secret = clientSecret;
      if (providerName === 'microsoft') params.scope = p.scope;
      const t = await exchange(p, params);
      if (!t.access_token || !t.refresh_token) throw new Error('The provider did not issue a refresh token. Check consent and OAuth configuration.');
      const identity = await withToken(p.identity, t.access_token);
      const email = providerName === 'google' ? identity.emailAddress : (identity.mail || identity.userPrincipalName);
      if (typeof email !== 'string' || !email.includes('@')) throw new Error('Could not verify the email account identity.');
      const existing = load().find(x => x.provider === providerName && x.email.toLowerCase() === email.toLowerCase());
      const account = {id:existing?.id || crypto.randomUUID(), provider:providerName, clientId:clientId.trim(), clientSecret, email, name:identity.displayName || email, accessToken:t.access_token, refreshToken:t.refresh_token, expiresAt:Date.now() + (Number(t.expires_in) || 3600) * 1000};
      // Preserve a recoverable authenticated account when initial sync fails.
      // The caller receives syncError and must not report a usable inbox yet.
      persist([...load().filter(x => x.id !== account.id), account]);
      try { return {account:publicAccount(account), messages:await inboxWithToken(account, t.access_token)}; }
      catch (e) { return {account:publicAccount(account), messages:[], syncError:e.message}; }
    } finally { connecting = false; }
  }
  return {
    list: () => load().map(publicAccount), connect,
    inbox: async id => { const a = find(id); return inboxWithToken(a, await token(a)); },
    message, send,
    remove: id => { find(id); persist(load().filter(a => a.id !== id)); return true; },
    forget: () => { accounts = undefined; },
  };
}
module.exports = {createEmailClient, authorization, PROVIDERS, REDIRECT};
