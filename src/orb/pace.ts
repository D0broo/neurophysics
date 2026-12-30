// Keeps 60 frames a second: when the card is late, the scene is drawn smaller. Learns it from the time between the frames.
const [late, good] = [19, 17.6];

// least is the smallest part of the size.
export function createPace(least = 0.5) {
  let part = 1;
  // The smallest size with which the card was late, the size before the last step up, and the usual time of a frame at the full size.
  let roof = 2;
  let safe = 0;
  let before = 0;
  let gaps: number[] = [];
  let calm = 0;
  let fixed = false;

  return {
    part: () => part,
    again(low = least) {
      least = low;
      [part, roof, safe, gaps, calm, fixed] = [1, 2, 0, [], 0, false];
    },
    // The size may grow again, whatever was learned before.
    free() {
      [roof, gaps, calm, fixed] = [2, [], 0, false];
    },
    count(gap: number) {
      if (fixed || gaps.push(gap) < 9) return;
      // The middle one: a single stop of the page is not the work of the card.
      const usual = gaps.sort((a, b) => a - b)[4];
      gaps = [];
      if (usual > late) {
        calm = 0;
        if (part === 1) before = usual;
        // A smaller scene has not helped: the phone saves its battery or is busy with something else.
        if (part === least && before < 40 && usual > before * 0.85) return void ([part, fixed] = [1, true]);
        roof = Math.min(roof, part);
        part = safe || Math.max(least, part * Math.max(0.6, Math.min(0.92, Math.sqrt(16 / usual))));
        safe = 0;
      } else if (usual < good && ++calm > 14) {
        calm = 0;
        safe = 0;
        const next = Math.min(1, part * 1.12);
        if (part < 1 && next < roof) [safe, part] = [part, next];
      }
    },
  };
}
