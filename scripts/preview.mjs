const ABBREVIATIONS = [
  "U.S.A.",
  "U.S.",
  "U.K.",
  "U.N.",
  "E.U.",
  "D.C.",
  "a.m.",
  "p.m.",
  "A.M.",
  "P.M.",
  "e.g.",
  "i.e.",
  "Mr.",
  "Mrs.",
  "Ms.",
  "Dr.",
  "Jr.",
  "Sr.",
  "St.",
  "vs.",
  "etc.",
  "Inc.",
  "Ltd.",
  "Co.",
  "No.",
  "Nos.",
  "Gen.",
  "Sen.",
  "Rep.",
  "Gov.",
  "Sgt.",
  "Jan.",
  "Feb.",
  "Mar.",
  "Apr.",
  "Jun.",
  "Jul.",
  "Aug.",
  "Sep.",
  "Sept.",
  "Oct.",
  "Nov.",
  "Dec.",
];

const PLACEHOLDER = "\u0000";

export function plainText(markdown) {
  return String(markdown)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function protect(text) {
  const tokens = [];
  const stash = (match) => {
    const key = `${PLACEHOLDER}${tokens.length}${PLACEHOLDER}`;
    tokens.push(match);
    return key;
  };

  let protectedText = text;
  for (const abbr of ABBREVIATIONS) {
    const escaped = abbr.replaceAll(".", "\\.");
    protectedText = protectedText.replace(new RegExp(`\\b${escaped}`, "gi"), stash);
  }

  protectedText = protectedText.replace(/\b([A-Z])\.(?=\s*[A-Z])/g, (match) => stash(match));
  protectedText = protectedText.replace(/(\d)\.(\d)/g, (_, left, right) => `${left}${stash(".")}${right}`);

  return { protectedText, tokens };
}

function restore(text, tokens) {
  return text.replace(new RegExp(`${PLACEHOLDER}(\\d+)${PLACEHOLDER}`, "g"), (_, index) => tokens[Number(index)]);
}

export function splitSentences(text) {
  const source = String(text).trim();
  if (!source) return [];

  const { protectedText, tokens } = protect(source);
  const sentences = [];
  const pattern = /[^.!?]+(?:[.!?]+["')\]]*)?(?=\s+|$)/g;
  let match;
  while ((match = pattern.exec(protectedText))) {
    const sentence = restore(match[0], tokens).trim();
    if (sentence) sentences.push(sentence);
  }

  return sentences.length ? sentences : [source];
}

export function makePreview(paragraph) {
  const plain = plainText(paragraph);
  if (!plain) return "";

  const sentences = splitSentences(plain);
  let preview = sentences[0] || plain;

  if (sentences[1] && preview.length < 160) {
    const combined = `${preview} ${sentences[1]}`;
    if (combined.length <= 300) preview = combined;
  }

  return preview;
}

export function isFullyItalic(paragraph) {
  const trimmed = String(paragraph).trim();
  return trimmed.startsWith("*") && trimmed.endsWith("*") && !trimmed.startsWith("**");
}
