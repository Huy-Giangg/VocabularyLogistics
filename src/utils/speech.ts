export function getSpeakableTerm(term: string): string {
  // Strip parenthetical abbreviations when speaking an isolated term if full phrase exists,
  // e.g. "Bill of Lading (B/L)" -> "Bill of Lading", "FCL (Full Container Load)" -> "FCL, Full Container Load"
  const leadAbbr = term.match(/^([A-Z0-9/&]{2,10})\s*\(([^)]+)\)$/);
  if (leadAbbr) {
    return `${leadAbbr[1]}. ${leadAbbr[2]}`;
  }
  return term.replace(/\s*\([^)]*\)/g, '').replace(/\s*\/\s*/g, ', ').trim();
}

export function speakText(
  text: string,
  accent: 'en-US' | 'en-GB' = 'en-US',
  rate: number = 1.0,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const exactMatch =
        voices.find((v) => v.lang.toLowerCase() === accent.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(accent.split('-')[0].toLowerCase()));
      if (exactMatch) {
        utterance.voice = exactMatch;
      }
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

