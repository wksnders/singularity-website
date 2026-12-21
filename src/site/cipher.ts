const LETTERS = 26;

/** Shifts A–Z and a–z by `shiftBy` places round the alphabet and leaves every other character alone. */
export const shiftLetters = (text: string, shiftBy: number): string =>
  text.replace(/[A-Za-z]/g, (letter) => {
    const first = letter <= 'Z' ? 65 : 97;
    return String.fromCharCode(first + ((((letter.charCodeAt(0) - first + shiftBy) % LETTERS) + LETTERS) % LETTERS));
  });

/** Each character of `text` with the 8-bit groups of its UTF-8 bytes. */
export function toBinaryGroups(text: string): { char: string; bits: string }[] {
  const encoder = new TextEncoder();
  return [...text].map((char) => ({
    char,
    bits: [...encoder.encode(char)].map((byte) => byte.toString(2).padStart(8, '0')).join(' '),
  }));
}
