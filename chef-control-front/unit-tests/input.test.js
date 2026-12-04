import test from 'node:test';
import assert from 'node:assert/strict';
import { decimalError, displayDecimal, normalizeDecimal } from '../src/utils/decimal.js';
import { isValidCnpj, isValidPhone } from '../src/utils/validators.js';

test('lê números no padrão brasileiro e com ponto decimal', () => {
  for (const [text, expected] of [['10,50', '10.50'], ['10.50', '10.50'], ['1.050,00', '1050.00'], ['1.000.000', '1000000'],
    ['0,125', '0.125'], ['0.125', '0.125'], ['1050', '1050'], ['10,', '10'], [',5', '0.5']]) {
    assert.equal(normalizeDecimal(text), expected, text);
  }
  assert.equal(displayDecimal('10.5'), '10,5');
});

test('recusa textos ambíguos ou inválidos em vez de adivinhar', () => {
  for (const text of ['1.000', '12.500', 'abc', '1,000.50', '10,5,0', '1e3', 'R$ 10']) assert.equal(normalizeDecimal(text), null, text);
  const rules = { required: true, min: '0', max: '100', decimals: 2 };
  assert.match(decimalError('1.000', rules), /ambíguo/);
  assert.match(decimalError('-3', rules), /mínimo/);
  assert.match(decimalError('101', rules), /máximo/);
  assert.match(decimalError('1,234', rules), /casas decimais/);
  assert.match(decimalError('1,5', { ...rules, decimals: 0 }), /inteiro/);
  assert.equal(decimalError('', rules), 'Preencha este campo.');
  assert.equal(decimalError('10,50', rules), '');
});

test('valida telefone com DDD', () => {
  for (const value of ['', '(85) 98765-4321', '8533334444', '+55 85 98765-4321']) assert.equal(isValidPhone(value), true, value);
  for (const value of ['abcdef', '123', '98765-4321', '+1 212 555 0100']) assert.equal(isValidPhone(value), false, value);
});

test('valida CNPJ numérico e alfanumérico', () => {
  for (const value of ['', '11.222.333/0001-81', '12.ABC.345/01DE-35']) assert.equal(isValidCnpj(value), true, value);
  for (const value of ['abc123', '11.222.333/0001-80', '00.000.000/0000-00']) assert.equal(isValidCnpj(value), false, value);
});
