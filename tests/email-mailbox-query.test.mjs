import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const {mailboxUrl} = createRequire(import.meta.url)('../email-client.js');
test('folder routing stays on official hosts and validates search input', () => {
  const mapping={inbox:['INBOX','inbox'],sent:['SENT','sentitems'],drafts:['DRAFT','drafts'],trash:['TRASH','deleteditems'],spam:['SPAM','junkemail']};
  for (const [folder,[label,graph]] of Object.entries(mapping)) {
    const gmail=new URL(mailboxUrl('google',folder,'hello & world'));
    assert.equal(gmail.host,'gmail.googleapis.com'); assert.equal(gmail.searchParams.get('labelIds'),label);
    assert.equal(gmail.searchParams.get('q'),'hello & world');
    assert.equal(gmail.searchParams.get('includeSpamTrash'),['trash','spam'].includes(folder)?'true':null);
    const ms=new URL(mailboxUrl('microsoft',folder,'hello & world'));
    assert.equal(ms.host,'graph.microsoft.com'); assert.equal(ms.pathname,`/v1.0/me/mailFolders/${graph}/messages`);
    assert.equal(ms.searchParams.get('$search'),'"hello & world"');
  }
  assert.throws(()=>mailboxUrl('google','../me',''),/folder/);
  assert.throws(()=>mailboxUrl('microsoft','inbox','a\r\nb'),/search/);
  assert.throws(()=>mailboxUrl('other','inbox',''),/provider/);
  assert.equal(new URL(mailboxUrl('microsoft','inbox','quote "x"')).searchParams.get('$search'),'"quote \\"x\\""');
});
