// Keeps 60 frames a second: when the card is late, the scene is drawn smaller. Learns it from the time between the frames.
const [late, good, least] = [19, 17.6, 0.5];

export function createPace() {
  let part = 1;
  // The smallest size with which the card was late, and the usual time of a frame before the first step down.
  let roof = 2;
  let before = 0;
  let [sum, count, calm] = [0, 0, 0];
  let fixed = false;

  return {
    part: () => part,
    again() {
      [part, roof, sum, count, calm, fixed] = [1, 2, 0, 0, 0, false];
    },
    count(gap: number) {
      // A long stop is not the work of the card.
      if (fixed || gap > 150) return;
      sum += gap;
      if (++count < 30) return;
      const usual = sum / count;
      sum = count = 0;
      if (usual > late) {
        calm = 0;
        if (part === 1) before = usual;
        // A smaller scene has not helped: the phone saves its battery or is busy with something else.
        if (part === least && usual > before * 0.85) return void ([part, fixed] = [1, true]);
        roof = Math.min(roof, part);
        part = Math.max(least, part * 0.84);
      } else if (usual < good && ++calm > 8 && part / 0.84 < roof) {
        part = Math.min(1, part / 0.84);
        calm = 0;
      }
    },
  };
}
