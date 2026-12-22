![Spoken words turn into keys pressing themselves and the answer appears](.github/readme-assets/hero.svg)

# Pro Calculator

A calculator you can talk to. Say "saat into aath" and it says 56.

**[Calculate →](https://yashraj-ghemud.github.io/pro_calculator/)**

<img src=".github/readme-assets/screen.jpg" alt="Screenshot of Pro Calculator" width="100%">

- Understands sums spoken in English, Hinglish and Hindi.
- History you can search, memory keys, and the full keyboard.
- Works offline after the first visit.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

Tests: `node --test`

## Good to know

- Voice uses the speech recognition built into Chrome and Edge, which needs internet. Other browsers get the calculator without the mic.
- For your own speech model, run [pro_calculator-backend](https://github.com/yashraj-ghemud/pro_calculator-backend) and give the page its address.
- Sums are worked out by a small parser in `engine.js`. Nothing you type is ever run as code.

---

Made by [Yashraj Ghemud](https://github.com/yashraj-ghemud).
