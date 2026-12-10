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

export function slokaCite(ref, lipi) {
  const match = String(ref).match(/(\d+)\.(\d+)/);
  if (!match) return ref;
  const title = lipi === "te" ? "భగవద్గీత" : "भगवद्गीता";
  return `${title} ${match[1]}.${match[2]}`;
}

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

function prose(text) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}

export function parseSlokas(markdown) {
  const parts = String(markdown).replace(/^\uFEFF/, "").split(/^# /m).slice(1);
  return parts.map((part) => {
    const breakAt = part.indexOf("\n");
    const ref = (breakAt === -1 ? part : part.slice(0, breakAt)).trim();
    const body = (breakAt === -1 ? "" : part.slice(breakAt + 1)).trim();
    const sections = body.split(/^## /m);
    const verse = sections[0].trim();
    const named = {};
    for (const section of sections.slice(1)) {
      const at = section.indexOf("\n");
      const name = (at === -1 ? section : section.slice(0, at)).trim().toLowerCase();
      named[name] = prose(at === -1 ? "" : section.slice(at + 1));
    }
    const source = named.source || "";
    if (!ref || !verse || !source) {
      throw new Error(`Each sloka needs a heading, the Sanskrit, and ## Source. Failed at: ${ref || "the end of the file"}`);
    }
    return { ref, verse, source };
  });
}

const source = typeof SLOKA_MARKDOWN === "string" ? SLOKA_MARKDOWN : "";
export const SLOKAS = source ? parseSlokas(source) : [];

export function slokaFor(iso) {
  const [, month, date] = iso.split("-").map(Number);
  return SLOKAS[((month - 1) * 31 + (date - 1)) % SLOKAS.length];
}
