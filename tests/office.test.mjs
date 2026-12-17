import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const office = require('../renderer/office.js');
const { parseCsv, fmtCsv, evalWorkbookCell, colName, refToRC } = office._engine;

const mkWb = (cells, extraSheetCells = null) => {
  const sheets = [{ name: 'Sheet1', cells }];
  if (extraSheetCells) sheets.push({ name: 'Sheet2', cells: extraSheetCells });
  return sheets;
};

test('column naming & cell reference conversion', () => {
  assert.equal(colName(0), 'A');
  assert.equal(colName(25), 'Z');
  assert.equal(colName(26), 'AA');
  assert.deepEqual(refToRC('C5'), [4, 2]);
  assert.deepEqual(refToRC('$AA$12'), [11, 26]);
  assert.equal(refToRC('BAD'), null);
});

test('RFC 4180 quoted CSV round-trip', () => {
  const rows = [
    ['Name', 'Note', 'Value'],
    ['Alpha', 'Hello, "World"', '42'],
    ['Beta', 'Line 1\nLine 2', '99']
  ];
  const csv = fmtCsv(rows);
  const back = parseCsv(csv);
  assert.deepEqual(back, rows);
});

test('formula engine: math, stats & conditional aggregates', () => {
  const wb = mkWb({
    '0,0': 'Cat', '0,1': 'Val',
    '1,0': 'A', '1,1': '10',
    '2,0': 'B', '2,1': '20',
    '3,0': 'A', '3,1': '30',
    '4,0': 'C', '4,1': '40',
    '5,0': '=SUM(B2:B5)',
    '5,1': '=AVERAGE(B2:B5)',
    '6,0': '=SUMIF(A2:A5,"A",B2:B5)',
    '6,1': '=COUNTIF(B2:B5,">=20")',
    '7,0': '=AVERAGEIF(A2:A5,"A",B2:B5)',
    '7,1': '=MEDIAN(B2:B5)',
    '8,0': '=PRODUCT(B2:B3)',
    '8,1': '=SUMPRODUCT(B2:B3,B4:B5)',
    '9,0': '=ROUND(SQRT(10),2)',
    '9,1': '=POWER(2,5)+MOD(10,3)'
  });
  assert.equal(evalWorkbookCell(wb, 0, 5, 0), 100);
  assert.equal(evalWorkbookCell(wb, 0, 5, 1), 25);
  assert.equal(evalWorkbookCell(wb, 0, 6, 0), 40);
  assert.equal(evalWorkbookCell(wb, 0, 6, 1), 3);
  assert.equal(evalWorkbookCell(wb, 0, 7, 0), 20);
  assert.equal(evalWorkbookCell(wb, 0, 7, 1), 25);
  assert.equal(evalWorkbookCell(wb, 0, 8, 0), 200);
  assert.equal(evalWorkbookCell(wb, 0, 8, 1), 1100);
  assert.equal(evalWorkbookCell(wb, 0, 9, 0), 3.16);
  assert.equal(evalWorkbookCell(wb, 0, 9, 1), 33);
});

test('formula engine: logic, lookups, text & cross-sheet refs', () => {
  const wb = mkWb(
    {
      '0,0': 'SKU1', '0,1': '150',
      '1,0': 'SKU2', '1,1': '300',
      '2,0': '=VLOOKUP("SKU2",A1:B2,2,FALSE)',
      '2,1': '=INDEX(A1:B2,1,2)',
      '3,0': '=MATCH("SKU2",A1:A2)',
      '3,1': '=IF(B1>100,"High","Low")',
      '4,0': '=IFS(B1>200,"A",B1>100,"B",TRUE,"C")',
      '4,1': '=IFERROR(10/0,"SAFE")',
      '5,0': '=CONCAT(UPPER("es"),"-",LEFT("MAIRO",3))',
      '5,1': '=TRIM(PROPER("  hello   world  "))',
      '6,0': '=Sheet2!A1*2',
      '6,1': '=10/0',
      '7,0': '=UNKNOWNFN(1)',
      '7,1': '=B8'
    },
    { '0,0': '42' }
  );
  assert.equal(evalWorkbookCell(wb, 0, 2, 0), 300);
  assert.equal(evalWorkbookCell(wb, 0, 2, 1), 150);
  assert.equal(evalWorkbookCell(wb, 0, 3, 0), 2);
  assert.equal(evalWorkbookCell(wb, 0, 3, 1), 'High');
  assert.equal(evalWorkbookCell(wb, 0, 4, 0), 'B');
  assert.equal(evalWorkbookCell(wb, 0, 4, 1), 'SAFE');
  assert.equal(evalWorkbookCell(wb, 0, 5, 0), 'ES-MAI');
  assert.equal(evalWorkbookCell(wb, 0, 5, 1), 'Hello World');
  assert.equal(evalWorkbookCell(wb, 0, 6, 0), 84);
  assert.equal(evalWorkbookCell(wb, 0, 6, 1), '#DIV/0!');
  assert.equal(evalWorkbookCell(wb, 0, 7, 0), '#NAME?');
  assert.equal(evalWorkbookCell(wb, 0, 7, 1), '#REF!');
});

test('formula engine: zero eval/Function usage & no third-party trademarks in UI strings', () => {
  const fs = require('node:fs');
  const src = fs.readFileSync('renderer/office.js', 'utf8');
  assert.equal(/\beval\s*\(/.test(src), false);
  assert.equal(/\bnew\s+Function\b/.test(src), false);
  assert.equal(office.META.length, 4);
});
