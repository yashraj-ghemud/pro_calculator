const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluate, understand } = require('../engine.js');

test('arithmetic', () => {
  for (const [input, expected] of [
    ['2+3*4', 14], ['(2+3)*4', 20], ['0.1+0.2', 0.3], ['8/0.5', 16], ['200*10%', 20],
    ['-3*-2', 6], ['2(3+4)', 14], ['1.5e+13+1', 15000000000001], ['100/10/2', 5], ['2--3', 5]
  ]) assert.equal(evaluate(input), expected, input);
});

test('bad input throws', () => {
  for (const input of ['', '2+', '5/0', '(1+2', '1..2', 'alert(1)', '2 3']) assert.throws(() => evaluate(input), undefined, input);
});

test('speech in English, Hinglish and Hindi', () => {
  for (const [speech, expression, answer] of [
    ['saat into aath', '7*8', 56], ['twenty five plus 3', '25+3', 28], ['do hazaar minus paanch sau', '2000-500', 1500],
    ['1,200 divided by four', '1200/4', 300], ['three point one four times 2', '3.14*2', 6.28],
    ['one lakh twenty thousand into two', '120000*2', 240000], ['सात गुणा आठ', '7*8', 56],
    ['two hundred thirty four plus one', '234+1', 235], ['200 into ten percent', '200*10%', 20]
  ]) {
    const heard = understand(speech);
    assert.deepEqual(heard, { action: 'calculate', expression }, speech);
    assert.equal(evaluate(heard.expression), answer);
  }
  assert.equal(understand('clear').action, 'clear');
  assert.equal(understand('stop listening').action, 'stop');
  assert.equal(understand('equals').action, 'calculate');
  assert.equal(understand('hello there').action, 'none');
  assert.deepEqual(understand('forty two'), { action: 'append_expression', expression: '42' });
});
