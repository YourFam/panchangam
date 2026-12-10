/** Gita verses on work and self-command. Sanskrit is the common text. The English is a short reading of the point. */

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
    meaning: "The lifting has to be done by you, and so does the sinking. No one else raises you, and no one else is the hand pulling you under. Take your own side and you find you were the friend. Go slack and blame the day, and you meet yourself as the enemy. The morning is decided by which of those two you put in charge."
  },
  {
    ref: "Bhagavad Gita 6.6",
    verse: "बन्धुरात्मात्मनस्तस्य येनात्मैवात्मना जितः ।\nअनात्मनस्तु शत्रुत्वे वर्तेतात्मैव शत्रुवत् ॥",
    meaning: "Mastery decides which face the self wears. Win yourself, and you have a friend beside you for the rest of the work: the mind obeys, the next hour is available. Fail to win yourself, and an enemy answers to your name. It delays, argues, and undoes the thing you just decided. There is no third person in this fight."
  },
  {
    ref: "Bhagavad Gita 6.26",
    verse: "यतो यतो निश्चरति मनश्चञ्चलमस्थिरम् ।\nततस्ततो नियम्यैतदात्मन्येव वशं नयेत् ॥",
    meaning: "The mind will leave. It is restless, and it runs to places that are not the work. You are not asked for a mind that never moves. You are asked to notice where it went and to lead it back from that exact place, home into yourself. The practice is the return. A mind caught and brought back is a mind under your sway."
  },
  {
    ref: "Bhagavad Gita 2.3",
    verse: "क्लैब्यं मा स्म गमः पार्थ नैतत्त्वय्युपपद्यते ।\nक्षुद्रं हृदयदौर्बल्यं त्यक्त्वोत्तिष्ठ परन्तप ॥",
    meaning: "Krishna does not comfort him. He calls the collapse a small faintness of heart, and he says it does not belong on Arjuna. The name he uses while Arjuna is still sitting is scorcher of foes. Grief has dressed itself up as depth. It is a shrinking. Throw it off and stand up. The day begins when you are on your feet."
  },
  {
    ref: "Bhagavad Gita 2.50",
    verse: "बुद्धियुक्तो जहातीह उभे सुकृतदुष्कृते ।\nतस्माद्योगाय युज्यस्व योगः कर्मसु कौशलम् ॥",
    meaning: "The person whose mind is yoked can work hard and walk away wearing neither a medal nor a guilt. Both stick, and both make the next action clumsy. Yoga here is that skill: the work done so cleanly that the glow of merit and the stain of fault do not stay in the hand. Set yourself to the work in that spirit. Cleverness is a poor substitute for it."
  },
  {
    ref: "Bhagavad Gita 3.4",
    verse: "न कर्मणामनारम्भान्नैष्कर्म्यं पुरुषोऽश्नुते ।\nन च संन्यसनादेव सिद्धिं समधिगच्छति ॥",
    meaning: "The still state beyond compulsive action is not reached by never starting, and perfection is not reached by announcing that you have renounced. Both feel like height. What has not been begun cannot ripen. The way through is a work you actually start."
  },
  {
    ref: "Bhagavad Gita 3.8",
    verse: "नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः ।\nशरीरयात्रापि च ते न प्रसिद्ध्येदकर्मणः ॥",
    meaning: "Do the work that is already yours, the one allotted, not the one you happen to feel like. Action stands higher than a proud doing of nothing. Even the carrying of the body through a day fails when you will not act: food, place, the simple fact of standing. The refusal that feels lofty fails that smallest test first. Begin. The rest of the teaching assumes you have."
  },
  {
    ref: "Bhagavad Gita 3.7",
    verse: "यस्त्विन्द्रियाणि मनसा नियम्यारभतेऽर्जुन ।\nकर्मेन्द्रियैः कर्मयोगमसक्तः स विशिष्यते ॥",
    meaning: "Hold the senses in with the mind, and then begin. The one who excels uses his hands, his speech, his feet, and he does not clutch at what the work pays him. Restraint and action are one motion. The senses are kept from running him, and they are not used as a reason to sit still. Unclinging, and in the work: that is the man this verse sets above the others."
  },
  {
    ref: "Bhagavad Gita 3.20",
    verse: "कर्मणैव हि संसिद्धिमास्थिता जनकादयः ।\nलोकसङ्ग्रहमेवापि सम्पश्यन्कर्तुमर्हसि ॥",
    meaning: "Janaka reached the end by ruling, not by leaving the kingdom. Perfection met him inside the work of a king. The order then widens. Act also because a world is held together by people who do their work where others can see it. When a capable person stops, the stopping spreads. Do the work with both in view: your own completion, and the holding of the world."
  },
  {
    ref: "Bhagavad Gita 3.35",
    verse: "श्रेयान्स्वधर्मो विगुणः परधर्मात्स्वनुष्ठितात् ।\nस्वधर्मे निधनं श्रेयः परधर्मो भयावहः ॥",
    meaning: "Your own work, done poorly, is still the better path. Another person's work, finished and praised, is the dangerous one. It looks like excellence, and it takes you off your own ground. Better to fall while doing what is yours than to shine in a life you borrowed. A duty that is not yours does not shelter you. It leaves you exposed. Stay with the work that has your name on it."
  },
  {
    ref: "Bhagavad Gita 18.46",
    verse: "यतः प्रवृत्तिर्भूतानां येन सर्वमिदं ततम् ।\nस्वकर्मणा तमभ्यर्च्य सिद्धिं विन्दति मानवः ॥",
    meaning: "There is one from whom every being sets out, and by whom all this is spread through. You reach perfection by worshipping that one through your own work. The worship is not a rite kept beside the job. The job is the rite. What your hands are already given to do, done toward that source, is the way across. Perfection meets you inside the work."
  }
];

export function slokaFor(iso) {
  const [, month, date] = iso.split("-").map(Number);
  return SLOKAS[((month - 1) * 31 + (date - 1)) % SLOKAS.length];
}
