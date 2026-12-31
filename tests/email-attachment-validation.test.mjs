import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {decodeMailAttachment} = createRequire(import.meta.url)('../email-client.js');
test('attachment decoding preserves bytes and rejects corruption and oversize input', () => {
  const bytes=Buffer.from('متن پیوست\n');
  for (const [provider,codec] of [['google','base64url'],['microsoft','base64']]) {
    const encoded=bytes.toString(codec);
    assert.deepEqual(decodeMailAttachment(encoded,provider,bytes.length),bytes);
    assert.throws(()=>decodeMailAttachment(encoded,provider,bytes.length+1),/size/);
    assert.throws(()=>decodeMailAttachment(encoded+'!',provider,bytes.length),/Invalid/);
    assert.throws(()=>decodeMailAttachment(encoded,provider,bytes.length,2),/size/);
    assert.throws(()=>decodeMailAttachment('a',provider,0),/encoding/);
  }
  assert.throws(()=>decodeMailAttachment('', 'other', 0),/provider/);
});
