export const codes = ["uk", "ru", "en", "de"] as const;
export const languages = ["Українська", "Русский", "English", "Deutsch"];

function read() {
  try {
    return Math.max(0, codes.indexOf(localStorage.getItem("neurophysics-lang") as "uk"));
  } catch {
    return 0;
  }
}

// The language is chosen once, when the page loads: 0 is Ukrainian, the main one.
export const lang = read();
export const code = codes[lang];
document.documentElement.lang = code;

export function speak(code: string) {
  localStorage.setItem("neurophysics-lang", code);
  location.reload();
}
