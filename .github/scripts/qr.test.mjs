import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../../qr/lib/qrcode.js', import.meta.url), 'utf8'), { window, TextEncoder });

function encode(text) {
  const qr = new window.QRCode(-1, window.QRErrorCorrectLevel.L);
  qr.addText(text);
  qr.make();
  return qr;
}

test('QRの数字・英数字・バイトモードで型番1の容量を使い切れる', () => {
  for (const [unit, length] of [
    ['0', 41],
    ['A', 25],
    ['a', 17],
  ]) {
    assert.equal(encode(unit.repeat(length)).typeNumber, 1);
    assert.equal(encode(unit.repeat(length + 1)).typeNumber, 2);
  }
});

test('UTF-8のECIを容量と出力に含め、ASCII入力と改行をそのまま扱う', () => {
  const qr = encode('あ'.repeat(5) + 'x');
  assert.equal(qr.typeNumber, 1);
  assert.equal(qr.dataCache[0], 0x71);
  assert.equal(qr.dataCache[1], 0xa4);
  assert.equal(encode('あ'.repeat(5) + 'xy').typeNumber, 2);
  assert.equal(encode('123\n').dataCache[0] >> 4, 4);
});

test('長い数字列は改行や日本語の見出しと分けて符号化する', () => {
  const digits = '1'.repeat(3000);
  for (const text of [digits + '\n', '番号：' + digits]) {
    assert.equal(encode(text).typeNumber, 25);
  }
  assert.throws(() => encode('1'.repeat(7090)), /code length overflow/);
});
