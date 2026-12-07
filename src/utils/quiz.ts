import { VocabWord } from '../types/vocab';

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getCandidatePatterns(word: VocabWord): string[] {
  const candidates = new Set<string>();
  const noParen = word.term.replace(/\([^)]*\)/g, '').trim();
  if (noParen) candidates.add(noParen);
  if (word.abbreviation) candidates.add(word.abbreviation);

  // Split slash options like "Carrier / Shipping line" -> ["Carrier", "Shipping line"]
  for (const part of noParen.split(/\s+\/\s+/)) {
    const clean = part.trim();
    if (clean) candidates.add(clean);
  }

  // Also allow plural / inflection matching for single or multi-word nouns (e.g. pallet -> pallets, tank -> tanks)
  const list = Array.from(candidates).filter((c) => c.length >= 2);
  list.sort((a, b) => b.length - a.length);
  return list;
}

export interface ExampleSegment {
  text: string;
  isMatch: boolean;
}

export function splitExampleWithMatch(example: string, word: VocabWord): ExampleSegment[] {
  const patterns = getCandidatePatterns(word);
  for (const pat of patterns) {
    // Allow optional plural 's' or 'es' on last word
    const regex = new RegExp(`(${escapeRegExp(pat)}(?:e?s)?)`, 'i');
    const match = example.match(regex);
    if (match && match.index !== undefined) {
      const start = match.index;
      const end = start + match[0].length;
      const segments: ExampleSegment[] = [];
      if (start > 0) segments.push({ text: example.slice(0, start), isMatch: false });
      segments.push({ text: example.slice(start, end), isMatch: true });
      if (end < example.length) segments.push({ text: example.slice(end), isMatch: false });
      return segments;
    }
  }
  return [{ text: example, isMatch: false }];
}

export function maskTermInExample(example: string, word: VocabWord): {
  masked: string;
  matchedInSentence: boolean;
} {
  const segments = splitExampleWithMatch(example, word);
  const hasMatch = segments.some((s) => s.isMatch);
  if (!hasMatch) {
    return { masked: example, matchedInSentence: false };
  }
  return {
    masked: segments.map((s) => (s.isMatch ? '________' : s.text)).join(''),
    matchedInSentence: true,
  };
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface McqOption {
  wordId: number;
  label: string;
  sublabel?: string;
}

export function generateMultipleChoiceOptions(
  target: VocabWord,
  allWords: VocabWord[],
  reverse: boolean,
): McqOption[] {
  // Prefer distractors from same day or adjacent days for realistic challenge
  const sameDay = allWords.filter((w) => w.id !== target.id && w.day === target.day);
  const nearDays = allWords.filter(
    (w) => w.id !== target.id && w.day !== target.day && Math.abs(w.day - target.day) <= 2,
  );
  const others = allWords.filter(
    (w) => w.id !== target.id && Math.abs(w.day - target.day) > 2,
  );

  const pool = [...shuffleArray(sameDay), ...shuffleArray(nearDays), ...shuffleArray(others)];
  const distractors: VocabWord[] = [];
  const usedLabels = new Set<string>([
    (reverse ? target.term : target.meaning).toLowerCase(),
  ]);

  for (const candidate of pool) {
    if (distractors.length >= 3) break;
    const label = (reverse ? candidate.term : candidate.meaning).toLowerCase();
    if (!usedLabels.has(label)) {
      usedLabels.add(label);
      distractors.push(candidate);
    }
  }

  const options = [target, ...distractors].map((w) => ({
    wordId: w.id,
    label: reverse ? w.term : w.meaning,
    sublabel: reverse ? w.ipa : undefined,
  }));

  return shuffleArray(options);
}

function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/['"`.,!?]/g, '')
    .replace(/\s+/g, ' ');
}

export function checkTypedAnswer(input: string, word: VocabWord): boolean {
  const normInput = normalizeAnswer(input);
  if (!normInput) return false;

  return word.acceptedAnswers.some((ans) => normalizeAnswer(ans) === normInput);
}

