// engine.js: the maths and the speech-to-formula parts, with no page code,
// so the same file runs in the browser and in `node --test`.
(function (root) {
  // ---- evaluating -------------------------------------------------------
  // Grammar: sum -> product -> unary -> percent -> number | ( sum )
  function evaluate(expression) {
    const tokens = String(expression).match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[-+*/%()]|\S/gi) || [];
    let i = 0;
    const fail = () => { throw new Error('Invalid expression'); };

    function sum() {
      let value = product();
      while (tokens[i] === '+' || tokens[i] === '-') {
        value = tokens[i++] === '+' ? value + product() : value - product();
      }
      return value;
    }
    function product() {
      let value = unary();
      for (;;) {
        if (tokens[i] === '*') { i++; value *= unary(); }
        else if (tokens[i] === '/') {
          i++;
          const by = unary();
          if (by === 0) throw new Error('Division by zero');
          value /= by;
        }
        else if (tokens[i] === '(') value *= unary(); // 2(3+4)
        else return value;
      }
    }
    function unary() {
      if (tokens[i] === '-') { i++; return -unary(); }
      if (tokens[i] === '+') { i++; return unary(); }
      let value = atom();
      while (tokens[i] === '%') { i++; value /= 100; }
      return value;
    }
    function atom() {
      const token = tokens[i++];
      if (token === '(') {
        const value = sum();
        if (tokens[i++] !== ')') fail();
        return value;
      }
      if (token === undefined || !/^[\d.]/.test(token)) fail();
      return parseFloat(token);
    }

    const value = sum();
    if (i !== tokens.length || !Number.isFinite(value)) fail();
    return parseFloat(value.toPrecision(14)); // hides 0.1 + 0.2 noise
  }

  // ---- listening --------------------------------------------------------
  const UNITS = {
    zero: 0, shunya: 0, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, tin: 3, four: 4, char: 4, chaar: 4,
    five: 5, paanch: 5, panch: 5, six: 6, chhe: 6, che: 6, chhah: 6, seven: 7, saat: 7, sat: 7, eight: 8, aath: 8, aat: 8,
    nine: 9, nau: 9, ten: 10, das: 10, eleven: 11, gyarah: 11, twelve: 12, barah: 12, thirteen: 13, terah: 13,
    fourteen: 14, chaudah: 14, fifteen: 15, pandrah: 15, sixteen: 16, solah: 16, seventeen: 17, satrah: 17,
    eighteen: 18, atharah: 18, nineteen: 19, unnis: 19, twenty: 20, bees: 20, pachees: 25, pachis: 25,
    thirty: 30, tees: 30, forty: 40, chalis: 40, fifty: 50, pachas: 50, sixty: 60, saath: 60, seventy: 70, sattar: 70,
    eighty: 80, assi: 80, ninety: 90, nabbe: 90,
    'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
    'दस': 10, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90
  };
  const SCALES = {
    hundred: 100, sau: 100, 'सौ': 100, thousand: 1000, hazaar: 1000, hazar: 1000, 'हज़ार': 1000, 'हजार': 1000,
    lakh: 1e5, lac: 1e5, 'लाख': 1e5, million: 1e6, crore: 1e7, karod: 1e7, 'करोड़': 1e7
  };
  const OPERATORS = [
    [/\b(?:divided by|divide by|divide|over|bhaag|bhag|bata)\b|भाग|बटा|÷/g, ' / '],
    [/\b(?:multiplied by|multiply by|multiply|times|into|guna|gunaa|x)\b|गुणा|इंटू|×/g, ' * '],
    [/\b(?:plus|add|and|jod|jodo|aur)\b|प्लस|जोड़ो|जोड़|और/g, ' + '],
    [/\b(?:minus|subtract|less|ghata|ghatao)\b|माइनस|घटाओ|घटा/g, ' - '],
    [/\b(?:percent|per cent|pratishat)\b|प्रतिशत/g, ' % '],
    [/\b(?:open bracket|bracket open)\b/g, ' ( '], [/\b(?:close bracket|bracket close)\b/g, ' ) '],
    [/\b(?:point|dot|dashamlav|decimal)\b|पॉइंट|दशमलव/g, ' . ']
  ];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Turns something like "saat into aath" or "twenty five plus 3" into { action, expression }.
  function understand(speech) {
    let text = ` ${String(speech).toLowerCase().replace(/(\d),(?=\d)/g, '$1')} `;
    if (/\b(?:stop listening|stop|band karo|ruko)\b|बंद करो|रुको/.test(text)) return { action: 'stop' };
    if (/\b(?:clear|reset|saaf|saf karo)\b|साफ/.test(text)) return { action: 'clear' };
    if (/\b(?:backspace|undo|delete|hatao)\b|हटाओ/.test(text)) return { action: 'backspace' };

    const asked = /\b(?:equals?|equal to|calculate|kitna|barabar)\b|कितना|बराबर|=/.test(text);
    for (const [pattern, sign] of OPERATORS) text = text.replace(pattern, sign);

    let out = '', total = 0, group = 0, open = false, decimals = false;
    const flush = () => {
      if (open) out += String(total + group);
      total = group = 0; open = false;
    };
    for (const word of text.match(/\d+\.\d+|\d+|[-+*/%().]|[^\s\d+*/%().-]+/g) || []) {
      const value = /^\d/.test(word) ? parseFloat(word) : has(UNITS, word) ? UNITS[word] : null;
      if (value !== null) {
        if (decimals) { out += String(value); continue; } // "point one four"
        // "twenty five" adds up; "one two" is typed as 12
        if (open && group && (group % 10 !== 0 || value >= 10) && group % 100 !== 0) group = group * 10 ** String(value).length + value;
        else group += value;
        open = true;
      } else if (has(SCALES, word)) {
        const scale = SCALES[word];
        if (scale === 100) group = (group || 1) * 100;
        else { total += (group || 1) * scale; group = 0; }
        open = true;
      } else if (word === '.') {
        if (!open) out += '0';
        flush(); out += '.'; decimals = true;
      } else if (/^[-+*/%()]$/.test(word)) {
        flush(); out += word; decimals = false;
      }
    }
    flush();
    if (!out) return { action: asked ? 'calculate' : 'none' };
    return { action: asked || /\d[-+*/%].*\d|\d%$/.test(out) ? 'calculate' : 'append_expression', expression: out };
  }

  root.ProCalcEngine = { evaluate, understand };
  if (typeof module !== 'undefined') module.exports = root.ProCalcEngine;
})(typeof window !== 'undefined' ? window : globalThis);
