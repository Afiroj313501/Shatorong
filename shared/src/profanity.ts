const EN_PROFANITY = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'slut'];
const BN_PROFANITY = ['মাগি', 'খানকি', 'চোদা', 'হারামি', 'কুত্তা', 'শালা'];

const ALL_WORDS = [...EN_PROFANITY, ...BN_PROFANITY];

function escapeRegex(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const PROFANITY_REGEX = new RegExp(ALL_WORDS.map((w) => escapeRegex(w)).join('|'), 'giu');

export function filterProfanity(input: string): string {
  return input.replace(PROFANITY_REGEX, (match) => '*'.repeat(Math.min(6, match.length)));
}
