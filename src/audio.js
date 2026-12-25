// 효과음과 음악은 코드로 만든다. 소리를 못 쓰는 환경에서도 게임은 계속된다
const NOTES = {
  catch: [[520, 0.06]], put: [[330, 0.04]], take: [[440, 0.04]], sale: [[660, 0.07], [880, 0.08]],
  coin: [[880, 0.06], [1320, 0.1]], ready: [[988, 0.08], [1319, 0.08], [1568, 0.18]], served: [[784, 0.08], [1047, 0.14]], skill: [[392, 0.08], [587, 0.08], [880, 0.16]], finale: [[523, 0.12], [784, 0.12], [1047, 0.25]], buy: [[523, 0.1], [659, 0.1], [784, 0.18]], done: [[523, 0.15], [659, 0.15], [784, 0.15], [1047, 0.4]],
};
// 잔잔한 다섯 음 가락 (0은 쉼)
const TUNE = [392, 0, 440, 523, 0, 440, 392, 0, 330, 0, 392, 440, 0, 392, 330, 0, 294, 0, 330, 392, 0, 523, 440, 0];

export function createAudio(settings) {
  let context = null;
  let step = 0;
  const played = {};

  const tone = (frequency, at, length, volume, type = 'triangle') => {
    const source = context.createOscillator();
    const gain = context.createGain();
    source.type = type;
    source.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(gain).connect(context.destination);
    source.start(at);
    source.stop(at + length);
  };
  const ready = () => context?.state === 'running' && !document.hidden;

  setInterval(() => {
    const note = TUNE[step++ % TUNE.length];
    if (ready() && settings.music && note) tone(note, context.currentTime, 0.9, 0.035, 'sine');
  }, 420);

  return {
    unlock() {
      try {
        context ??= new AudioContext();
        if (context.state !== 'running') context.resume().catch(() => {});
      } catch { context = null; }
    },
    play(event) {
      if (!ready() || !settings.sound || !NOTES[event]) return;
      const now = context.currentTime;
      if (now - (played[event] ?? -1) < 0.07) return; // 한꺼번에 몰려도 시끄럽지 않게
      played[event] = now;
      let at = now;
      for (const [frequency, length] of NOTES[event]) { tone(frequency, at, length, 0.11); at += length * 0.7; }
    },
  };
}
