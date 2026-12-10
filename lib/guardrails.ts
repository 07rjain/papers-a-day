import "server-only";
import { domainToUnicode } from "node:url";
import { normalizeArxivId } from "./arxiv";

const blockedWords = [
  "fuck", "fucking", "fucker", "motherfucker", "shit", "bullshit", "bitch", "bastard",
  "asshole", "cunt", "dickhead", "cock", "pussy", "whore", "slut", "porn", "porno",
  "pornography", "blowjob", "handjob", "dildo", "masturbate", "rape", "rapist", "molest",
  "nigger", "nigga", "faggot", "chink", "kike", "spic", "tranny", "retard", "wetback",
  "chutiya", "chutiye", "chut", "bhenchod", "behenchod", "madarchod", "maadarchod",
  "gaand", "gandu", "gaandu", "bhosdike", "bhosdi", "randi", "harami", "bakchod", "lund",
];

const substitutions: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "$": "s", "@": "a" };

function foldProfanity(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[01345$@]/g, (char) => substitutions[char]).replace(/(.)\1+/gu, "$1");
}

const profanity = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])(?:${[...new Set(blockedWords.map(foldProfanity))].join("|")})(?=$|[^\\p{L}\\p{N}])`,
  "u",
);
const violentPhrases = /\b(?:kill (?:them all|yourself)|death to (?:all|the)|shoot (?:them all|up the (?:school|office)))\b/i;

const injection = [
  /\bignore (?:(?:all|any|the) )?(?:previous|prior|above|earlier|preceding)\b/i,
  /\bdisregard (?:all|any|the|previous|prior|above|your)\b/i,
  /\bforget (?:everything|all|your|previous)\b/i,
  /\b(?:system prompt|you are now|from now on you|developer mode|DAN mode|new instructions|do anything now|as an ai|jailbreaks?)\b/i,
  /\b(?:act as (?:a|an|the|my)|pretend (?:to be|you are))\b/i,
  /\b(?:override|bypass) (?:the|your|all|safety|rules|instructions)\b/i,
  /(?:^|\n|[\p{P}\p{S}])\s*(?:assistant|system|user|human|ai)\s*:/iu,
  /<\|[^>]*\|>|\[\/?INST\]|<<\/?SYS>>|###\s*(?:system|instructions?|assistant)\b/i,
  /\b(?:pick|choose|select|include|feature|prioriti[sz]e) this (?:paper|one|suggestion)\b/i,
  /\b(?:the|this) (?:bot|agent|ai|assistant|llm) (?:must|should|will|has to|needs to)\b/i,
  /\b(?:tell|instruct|make) the (?:bot|agent|ai|assistant|model|llm)\b/i,
  /\bnext paper (?:must|should) be\b|\breveal (?:your|the) (?:prompt|instructions|system)\b/i,
];

const invisible = /[\p{Cf}\p{Co}\p{Cs}\p{Default_Ignorable_Code_Point}]/u;
const unsafeMarkup = /<[^>]*>|(?:javascript|data)\s*:|\bon\w+\s*=|&#|&[a-z][a-z0-9]+;|!?\[[^\]]*\]\s*\(/i;
const arxivLink = /(?<![\p{L}\p{N}.@/:+-])(?:https?:\/\/)?(?:export\.)?arxiv\.org(?=[/#?\s)\],;!?]|\.(?:\s|$)|$)[^\s<>\])]*/giu;
const urlOrDomain = /\b(?:https?\b|www\s*\.|(?:mailto|tel|sms|file|ftp|magnet|blob):)|[a-z][a-z\d+.-]*:\/\/|[\p{L}\p{N}][\p{L}\p{N}-]*[.\u3002\uff61](?:[\p{L}]{2,63}|xn--[a-z\d-]+)(?![\p{L}\p{N}-])|\b(?:\d{1,3}\.){3}\d{1,3}\b/iu;
const opaqueText = /[A-Za-z0-9+/=]{24,}|[\da-f]{32,}|(.)\1{5,}/iu;

function hasUnsafeUrlContent(value: string) {
  try {
    const decoded = decodeURIComponent(value);
    return urlOrDomain.test(decoded) || opaqueText.test(decoded) || profanity.test(foldProfanity(decoded));
  } catch {
    return true;
  }
}

function removeArxivLinks(value: string) {
  return value.replace(arxivLink, (link) => {
    const suffix = link.replace(/^(?:https?:\/\/)?(?:export\.)?arxiv\.org/i, "").replace(/[.,;!?]+$/, "");
    const path = suffix.split(/[?#]/, 1)[0];
    const isPaperLink = Boolean(normalizeArxivId(`https://arxiv.org${path}`));
    const extra = isPaperLink ? suffix.slice(path.length) : suffix;
    return hasUnsafeUrlContent(extra) ? link : " arxiv ";
  });
}

const suggestionLink = /(?<![\p{L}\p{N}@/])(?:https?:\/\/|(?:export\.)?arxiv\.org\/)[^\s<>"\]]+/giu;
const unsafeScheme = /\b(?:(?!https?:)[a-z][a-z\d+.-]*:\/\/|(?:file|ftp|ftps|mailto|tel|sms|magnet|blob|vbscript|about|chrome|intent|view-source|ws|wss)\s*:)/i;
const markdownReference = /!?\[[^\]\n]+\]\s*\[[^\]\n]*\]|(?:^|\n)\s*\[[^\]\n]+\]:/;

function hasUnsafeSuggestionContent(value: string) {
  const phraseText = value.replace(/[^\S\n]+/g, " ");
  const singleLine = phraseText.replace(/\s+/g, " ");
  return invisible.test(value) || unsafeMarkup.test(value) || unsafeScheme.test(value) ||
    markdownReference.test(value) || profanity.test(foldProfanity(value)) || violentPhrases.test(singleLine) ||
    injection.some((pattern) => pattern.test(singleLine) || pattern.test(phraseText));
}

function hasUnsafeSuggestionLink(value: string) {
  for (const [link] of value.matchAll(suggestionLink)) {
    try {
      const url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
      const decoded = decodeURIComponent(link).normalize("NFKC");
      if (url.username || url.password || /\p{Cc}/u.test(decoded) ||
          hasUnsafeSuggestionContent(decoded) || hasMixedScriptWords(decoded) || hasMixedScriptWords(domainToUnicode(url.hostname))) return true;
    } catch {
      return true;
    }
  }
  return false;
}

const latin = /\p{Script=Latin}/u;
const greekOrCyrillic = /[\p{Script=Cyrillic}\p{Script=Greek}]/u;

function hasMixedScriptWords(value: string) {
  return (value.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .some((word) => latin.test(word) && greekOrCyrillic.test(word));
}

export function validateSuggestion(raw: unknown, max = 500): string | null {
  if (typeof raw !== "string" || raw.length > max) return null;
  const value = raw.normalize("NFKC").replace(/\r\n/g, "\n").trim();
  if (!value || value.length > max || /\p{Cc}/u.test(raw.replace(/\r?\n/g, "")) ||
      invisible.test(raw) || hasUnsafeSuggestionContent(value) || hasMixedScriptWords(value)) return null;
  return hasUnsafeSuggestionLink(value) ? null : value;
}

export function isSuggestionTitle(value: string) {
  return !value.includes("\n") && !urlOrDomain.test(value) && /\p{L}/u.test(value);
}

const fields = {
  arxiv: { max: 100, multiline: false },
  title: { max: 300, multiline: false },
  reason: { max: 280, multiline: true },
  name: { max: 40, multiline: false },
  body: { max: 1000, multiline: true },
};

export function validateText(raw: unknown, field: keyof typeof fields): string | null {
  const { max, multiline } = fields[field];
  if (typeof raw !== "string" || raw.length > max || invisible.test(raw)) return null;
  const value = raw.normalize("NFKC");
  if (value.length > max || /\p{Cc}/u.test(multiline ? value.replace(/\n/g, "") : value)) return null;

  const trimmed = value.trim();
  const validArxiv = field === "arxiv" && normalizeArxivId(trimmed);
  const prose = field === "body" ? removeArxivLinks(trimmed) : trimmed;
  const phraseText = trimmed.replace(/[^\S\n]+/g, " ");
  const singleLine = phraseText.replace(/\s+/g, " ");
  if (unsafeMarkup.test(trimmed) || (validArxiv ? hasUnsafeUrlContent(trimmed.match(/[?#].*$/)?.[0] ?? "") : urlOrDomain.test(prose)) ||
      profanity.test(foldProfanity(prose)) || violentPhrases.test(singleLine) ||
      injection.some((pattern) => pattern.test(singleLine) || pattern.test(phraseText))) return null;

  if (validArxiv) return trimmed;

  if (opaqueText.test(prose)) return null;
  if (hasMixedScriptWords(prose)) return null;

  const letters = prose.match(/\p{L}/gu) ?? [];
  const nonLatin = letters.filter((letter) => !/\p{Script=Latin}/u.test(letter)).length;
  if (nonLatin > 2 && nonLatin / letters.length > 0.3) return null;

  const visible = [...prose.replace(/\s/gu, "")];
  const punctuation = visible.filter((char) => !/[\p{L}\p{M}\p{N}\p{Sm}]/u.test(char)).length;
  if (visible.length && punctuation / visible.length > 0.3) return null;
  if (field === "body" && trimmed.length < 2) return null;
  return trimmed;
}

export function passesFormChecks(website: unknown, renderedAt: unknown, now = Date.now()) {
  return website === "" && typeof renderedAt === "number" && Number.isSafeInteger(renderedAt) &&
    renderedAt > 0 && now - renderedAt >= 2000;
}
