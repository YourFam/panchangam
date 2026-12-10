/** Telugu lipi, and the morning list read from src/slokas.md. The build supplies that file as SLOKA_MARKDOWN. */

const VOWELS = {
  "अ": "అ", "आ": "ఆ", "इ": "ఇ", "ई": "ఈ", "उ": "ఉ", "ऊ": "ఊ",
  "ऋ": "ఋ", "ॠ": "ౠ", "ऌ": "ఌ", "ॡ": "ౡ",
  "ए": "ఏ", "ऐ": "ఐ", "ओ": "ఓ", "औ": "ఔ"
};

const MARKS = {
  "ा": "ా", "ि": "ి", "ी": "ీ", "ु": "ు", "ू": "ూ",
  "ृ": "ృ", "ॄ": "ౄ", "ॢ": "ౢ", "ॣ": "ౣ",
  "े": "ే", "ै": "ై", "ो": "ో", "ौ": "ౌ",
  "ं": "ం", "ः": "ః", "ँ": "ఁ"
};

const CONS = {
  "क": "క", "ख": "ఖ", "ग": "గ", "घ": "ఘ", "ङ": "ఙ",
  "च": "చ", "छ": "ఛ", "ज": "జ", "झ": "ఝ", "ञ": "ఞ",
  "ट": "ట", "ठ": "ఠ", "ड": "డ", "ढ": "ఢ", "ण": "ణ",
  "त": "త", "थ": "థ", "द": "ద", "ध": "ధ", "न": "న",
  "प": "ప", "फ": "ఫ", "ब": "బ", "भ": "భ", "म": "మ",
  "य": "య", "र": "ర", "ल": "ల", "व": "వ",
  "श": "శ", "ष": "ష", "स": "స", "ह": "హ",
  "ळ": "ళ"
};

export function toTelugu(text) {
  let out = "";
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (VOWELS[ch]) out += VOWELS[ch];
    else if (MARKS[ch]) out += MARKS[ch];
    else if (ch === "ऽ") out += "ఽ";
    else if (CONS[ch]) {
      out += CONS[ch];
      if (chars[i + 1] === "्") {
        out += "్";
        i += 1;
      }
    } else out += ch;
  }
  return out;
}

export function parseSlokas(markdown) {
  const parts = String(markdown).replace(/^\uFEFF/, "").split(/^# /m).slice(1);
  return parts.map((part) => {
    const breakAt = part.indexOf("\n");
    const ref = (breakAt === -1 ? part : part.slice(0, breakAt)).trim();
    const body = (breakAt === -1 ? "" : part.slice(breakAt + 1)).trim();
    const gap = body.search(/\n\s*\n/);
    const verse = (gap === -1 ? "" : body.slice(0, gap)).trim();
    const meaning = (gap === -1 ? "" : body.slice(gap))
      .trim()
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n\n");
    if (!ref || !verse || !meaning) {
      throw new Error(`Each sloka needs a heading, the Sanskrit, a blank line, and the English. Failed at: ${ref || "the end of the file"}`);
    }
    return { ref, verse, meaning };
  });
}

const source = typeof SLOKA_MARKDOWN === "string" ? SLOKA_MARKDOWN : "";
export const SLOKAS = source ? parseSlokas(source) : [];

export function slokaFor(iso) {
  const [, month, date] = iso.split("-").map(Number);
  return SLOKAS[((month - 1) * 31 + (date - 1)) % SLOKAS.length];
}
