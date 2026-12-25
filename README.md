# Tarjuma

A checker for English to Pashto and Dari translations. *Tarjuma* (ترجمه) means translation in both languages.

**[Open the live demo](https://nabiullahsultani28-png.github.io/tarjuma/)**

![Tarjuma with English and Pashto side by side, a wrong time and a lost "not" marked](docs/tarjuma.png)

## The problem

The mistakes that do the most harm in a translation are often small: 14:30 that becomes 13:30, or a "do not" that loses its "not". This tool looks for exactly these. Pashto is my first language and I'm fluent in Dari.

## What it finds

| Check | Example |
| --- | --- |
| Numbers | The English says 14:30 and the translation says ۱۳:۳۰ |
| Missing "not" | "Do not use" translated as "use" |
| Codes and links | `{office_phone}` left out |
| Agreed terms | One English term translated in two ways |
| Wrong language | Pashto letters such as ښ or ځ in a Dari text |
| Letters | Arabic ك in place of ک, گ in place of Pashto ګ |
| Digits, punctuation, spacing | 2 in place of ۲, ? in place of ؟, a space in می‌رود |

Style slips can be fixed with one click. Meaning is never changed by the tool.

## Run it

There is nothing to build or install. Serve the folder and open it in a browser:

```sh
npm start   # http://localhost:8000, needs Python 3
npm test    # needs Node 20 or newer
```

The checks are in [`src/engine.js`](src/engine.js), away from the page code, and have their own [tests](test/engine.test.js).

## Good to know

- A personal project, built with help from AI coding tools. The demo notice is invented, with mistakes put in on purpose.
- It finds slips. It can't judge meaning, tone or grammar, and the "not" check can miss a case. A person has the last word.
- Your text stays in your browser.

IBM Plex Sans and Noto Naskh Arabic are used under the SIL Open Font License ([Plex](assets/fonts/OFL-IBM-Plex-Sans.txt), [Naskh](assets/fonts/OFL-Noto-Naskh-Arabic.txt)).
