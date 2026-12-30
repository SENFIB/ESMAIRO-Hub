import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(readFileSync(new URL('../renderer/comms.js', import.meta.url), 'utf8'), {window});
const extract = text => JSON.parse(JSON.stringify(window.ESMAIRO_COMMS.extractEntities(text)));

test('card extraction validates checksum, boundaries and normalized digits', () => {
  for (const value of ['4111-1111-1111-1111', '۴۱۱۱ ۱۱۱۱ ۱۱۱۱ ۱۱۱۱', '٤١١١ ١١١١ ١١١١ ١١١١']) {
    assert.equal(extract('Card: ' + value).cards[0].digitsOnly, '4111111111111111');
  }
  assert.equal(extract('4111 1111 1111 1112').cards.length, 0);
  assert.equal(extract('0000 0000 0000 0000').cards.length, 0);
  assert.equal(extract('123 4111 1111 1111 1111').cards.length, 0);
  assert.equal(extract('4111 1111 1111 1111 456').cards.length, 0);
});

test('Iranian IBAN copies exactly 24 digits including leading zeroes', () => {
  const digits = '012345678901234567890123';
  for (const value of ['IR' + digits, 'ir 0123-4567 8901/2345 6789_0123', 'IR۰۱۲۳۴۵۶۷۸۹۰۱۲۳۴۵۶۷۸۹۰۱۲۳']) {
    const result = extract('شبا: ' + value);
    assert.equal(result.shabas.length, 1);
    assert.equal(result.shabas[0].withIr, 'IR' + digits);
    assert.equal(result.shabas[0].withoutIr, digits);
    assert.equal(result.cards.length, 0);
    assert.equal(result.phones.length, 0);
  }
  for (const value of ['IR123456789012', 'IR01234567890123456789012', 'IR0123456789012345678901234', 'IR012345678901234567890123 99']) {
    assert.equal(extract(value).shabas.length, 0);
  }
});

test('phone and authentication extraction continue to work', () => {
  const result = extract('شماره: ۰۹۱۲۱۲۳۴۵۶۷\nکد ورود: 123456');
  assert.equal(result.phones[0].digitsOnly, '09121234567');
  assert.equal(result.otps[0].code, '123456');
});
