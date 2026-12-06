// Shared schematic frame geometry. The coordinates are millimeters with y along the root axis.
const TAU = 2 * Math.PI;
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const lerp = (a, b, t) => a + (b - a) * t;

const BEV = {
  cols: 12,
  rows: [0, 0.12, 0.29, 0.50, 0.71, 0.88, 1],
  profile: [[0, 11.7], [0.18, 11.42], [0.78, 11.42], [1, 11.7]]
};
const SEV = {
  cols: 15,
  rows: [0, 0.065, 0.15, 0.25, 0.36, 0.49, 0.63, 0.78, 0.92, 1],
  profile: [[0, 12.1], [0.14, 11.55], [0.37, 10.25], [0.64, 11.65], [0.92, 13.5], [1, 13.1]]
};

function profileRadius(profile, u) {
  for (let i = 1; i < profile.length; i++) {
    const [u1, r1] = profile[i];
    if (u <= u1) {
      const [u0, r0] = profile[i - 1];
      return lerp(r0, r1, (u - u0) / (u1 - u0));
    }
  }
  return profile[profile.length - 1][1];
}

export function getTaviFrame(state) {
  const { platform, params, devices } = state;
  const isSev = platform.id === 'sev';
  const { cols, rows, profile } = isSev ? SEV : BEV;
  const height = platform.frameHeightMm;
  const yBot = -params.depthMm;
  const angle = params.commissuralAligned ? 0 : Math.PI / 3;
  const release = isSev && state.stepIndex === 3 ? 0 : devices.expansion;
  const radiusAt = (u) => {
    const progress = isSev && release < 1 ? clamp01((release - u) / 0.32) : release;
    const shape = progress * progress * (3 - 2 * progress);
    return lerp(isSev ? 2.9 : 3.1, profileRadius(profile, clamp01(u)), shape);
  };
  const point = (u, cell) => {
    const theta = angle + TAU * cell / cols;
    const radius = radiusAt(u);
    return [radius * Math.cos(theta), yBot + u * height, radius * Math.sin(theta)];
  };
  const segments = [];
  if (devices.prosthesisVisible) {
    for (let row = 0; row < rows.length - 1; row++) {
      const phase = (row % 2) * 0.5;
      for (let col = 0; col < cols; col++) {
        const low = point(rows[row], col + phase);
        segments.push(
          [low, point(rows[row + 1], col + phase - 0.5)],
          [low, point(rows[row + 1], col + phase + 0.5)]
        );
      }
    }
  }
  return { segments, radiusAt, height, yBot };
}
