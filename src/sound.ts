import { prefs } from "./prefs";

let audio: AudioContext | undefined;
let last = 0;

// A bubble bursts: the pitch slides up and fades.
export function bubble(pitch = 320, volume = 0.05) {
  if (!prefs.sound) return;
  audio ??= new AudioContext();
  void audio.resume();
  const start = audio.currentTime;
  const wave = audio.createOscillator();
  const gain = audio.createGain();
  wave.frequency.setValueAtTime(pitch, start);
  wave.frequency.exponentialRampToValueAtTime(pitch * 2.6, start + 0.11);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
  wave.connect(gain).connect(audio.destination);
  wave.start(start);
  wave.stop(start + 0.17);
}

const target = "a, button, summary";

addEventListener("pointerover", (e) => {
  const item = (e.target as Element).closest?.(target);
  if (!audio || !item || item.contains(e.relatedTarget as Node | null) || e.timeStamp - last < 110) return;
  last = e.timeStamp;
  bubble(620 + 60 * ((item.textContent ?? "").length % 6), 0.012);
});
addEventListener("click", (e) => (e.target as Element).closest?.(target) && bubble(240 + 160 * Math.random()));
