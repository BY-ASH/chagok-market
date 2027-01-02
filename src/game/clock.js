// 한 장 사이에 흐른 시간(초). 브라우저가 주는 첫 시각은 시작 시각보다 앞설 수 있어서 0 밑으로는 내리지 않아요.
export const frameDt = (now, last) => Math.max(0, Math.min((now - last) / 1000, 0.1));
