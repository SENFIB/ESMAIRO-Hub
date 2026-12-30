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

test('international IBANs require country length and MOD-97 checksum', () => {
  const values = [
    ['IR820540102680020817909002','ir 8205-4010 2680/0208 1790_9002'],
    ['DE89370400440532013000','de89 3704 0044 0532 0130 00'],
    ['GB82WEST12345698765432','gb82-west-1234-5698-7654-32'],
    ['FR1420041010050500013M02606','FR14 2004 1010 0505 0001 3M02 606']
  ];
  for (const [normalized, input] of values) {
    const result = extract('IBAN: ' + input + ', thanks');
    assert.equal(result.shabas.length, 1, input);
    assert.equal(result.shabas[0].withIr, normalized);
    assert.equal(result.shabas[0].withoutIr, normalized.slice(2));
    assert.equal(result.cards.length, 0);
  }
  assert.equal(extract('IR۸۲۰۵۴۰۱۰۲۶۸۰۰۲۰۸۱۷۹۰۹۰۰۲').shabas[0].withIr,values[0][0]);
  for (const invalid of ['DE89370400440532013001', 'GB82WEST1234569876543', 'ZZ89370400440532013000', 'FR1420041010050500013M02606X', 'IR820540102680020817909002 99']) {
    assert.equal(extract(invalid).shabas.length, 0, invalid);
  }
});

test('phone and authentication extraction continue to work', () => {
  const result = extract('شماره: ۰۹۱۲۱۲۳۴۵۶۷\nکد ورود: 123456');
  assert.equal(result.phones[0].digitsOnly, '09121234567');
  assert.equal(result.otps[0].code, '123456');
});
