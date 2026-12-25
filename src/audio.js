// 효과음은 코드로 만든다. 소리를 못 쓰는 환경에서도 게임은 계속된다
const NOTES = {
  catch: [[520, 0.06]], put: [[330, 0.04]], take: [[440, 0.04]], sale: [[660, 0.07], [880, 0.08]],
  coin: [[880, 0.06], [1320, 0.1]], buy: [[523, 0.1], [659, 0.1], [784, 0.18]], done: [[523, 0.15], [659, 0.15], [784, 0.15], [1047, 0.4]],
};

export function createAudio() {
  let context = null;
  let muted = false;
  return {
    unlock() {
      try {
        context ??= new AudioContext();
        if (context.state === 'suspended') context.resume();
      } catch { context = null; }
    },
    play(event) {
      if (muted || context?.state !== 'running' || !NOTES[event]) return;
      let at = context.currentTime;
      for (const [frequency, length] of NOTES[event]) {
        const tone = context.createOscillator();
        const gain = context.createGain();
        tone.type = 'triangle';
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(0.12, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + length);
        tone.connect(gain).connect(context.destination);
        tone.start(at);
        tone.stop(at + length);
        at += length * 0.7;
      }
    },
    setMuted(value) { muted = value; },
  };
}
