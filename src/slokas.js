/** Gita verses on work and self-command. The English is ours. Sanskrit is the common text. */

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

export const SLOKAS = [
  {
    ref: "Bhagavad Gita 6.5",
    verse: "उद्धरेदात्मनात्मानं नात्मानमवसादयेत् ।\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः ॥",
    meaning: "Lift yourself by yourself. Do not let yourself sink. You alone are your friend, and you alone are your enemy."
  },
  {
    ref: "Bhagavad Gita 6.6",
    verse: "बन्धुरात्मात्मनस्तस्य येनात्मैवात्मना जितः ।\nअनात्मनस्तु शत्रुत्वे वर्तेतात्मैव शत्रुवत् ॥",
    meaning: "The self is a friend to the one who has mastered himself. For the one who has not, the self stands as an enemy."
  },
  {
    ref: "Bhagavad Gita 6.26",
    verse: "यतो यतो निश्चरति मनश्चञ्चलमस्थिरम् ।\nततस्ततो नियम्यैतदात्मन्येव वशं नयेत् ॥",
    meaning: "Wherever the restless, unsteady mind runs, draw it back from there and bring it under your own sway."
  },
  {
    ref: "Bhagavad Gita 2.3",
    verse: "क्लैब्यं मा स्म गमः पार्थ नैतत्त्वय्युपपद्यते ।\nक्षुद्रं हृदयदौर्बल्यं त्यक्त्वोत्तिष्ठ परन्तप ॥",
    meaning: "Do not give way to weakness, Arjuna. It does not suit you. Cast off this small faintness of heart and stand up."
  },
  {
    ref: "Bhagavad Gita 2.50",
    verse: "बुद्धियुक्तो जहातीह उभे सुकृतदुष्कृते ।\nतस्माद्योगाय युज्यस्व योगः कर्मसु कौशलम् ॥",
    meaning: "The person of steady mind leaves both good deeds and bad deeds behind. Set yourself to yoga. Yoga is skill in the work."
  },
  {
    ref: "Bhagavad Gita 3.4",
    verse: "न कर्मणामनारम्भान्नैष्कर्म्यं पुरुषोऽश्नुते ।\nन च संन्यसनादेव सिद्धिं समधिगच्छति ॥",
    meaning: "A person does not reach freedom by refusing to begin the work, nor does he reach perfection by renunciation alone."
  },
  {
    ref: "Bhagavad Gita 3.8",
    verse: "नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः ।\nशरीरयात्रापि च ते न प्रसिद्ध्येदकर्मणः ॥",
    meaning: "Do the work that is yours. Action is better than doing nothing. Even the keeping of the body fails without work."
  },
  {
    ref: "Bhagavad Gita 3.7",
    verse: "यस्त्विन्द्रियाणि मनसा नियम्यारभतेऽर्जुन ।\nकर्मेन्द्रियैः कर्मयोगमसक्तः स विशिष्यते ॥",
    meaning: "He who holds the senses with the mind and sets the organs of action to their work, without clinging, excels."
  },
  {
    ref: "Bhagavad Gita 3.20",
    verse: "कर्मणैव हि संसिद्धिमास्थिता जनकादयः ।\nलोकसङ्ग्रहमेवापि सम्पश्यन्कर्तुमर्हसि ॥",
    meaning: "Janaka and others reached perfection by work alone. You too should act, seeing that the work holds the world together."
  },
  {
    ref: "Bhagavad Gita 3.35",
    verse: "श्रेयान्स्वधर्मो विगुणः परधर्मात्स्वनुष्ठितात् ।\nस्वधर्मे निधनं श्रेयः परधर्मो भयावहः ॥",
    meaning: "Better your own duty, done poorly, than another’s duty done well. Death in your own duty is better. Another’s duty brings danger."
  },
  {
    ref: "Bhagavad Gita 18.46",
    verse: "यतः प्रवृत्तिर्भूतानां येन सर्वमिदं ततम् ।\nस्वकर्मणा तमभ्यर्च्य सिद्धिं विन्दति मानवः ॥",
    meaning: "Worship, through your own work, the one from whom all beings come and by whom all this is spread. That is how a person reaches perfection."
  }
];

export function slokaFor(iso) {
  const [, month, date] = iso.split("-").map(Number);
  return SLOKAS[((month - 1) * 31 + (date - 1)) % SLOKAS.length];
}
