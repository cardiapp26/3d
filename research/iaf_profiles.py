"""Run python3 research/iaf_profiles.py /tmp/eps-iaf1.dat from repository root.
Input https://physionet.org/files/iafdb/1.0.0/iaf1_ivc.dat (ODC-By 1.0).
Exploratory morphology only. The labels denote right atrial bipoles.
"""
import hashlib
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, find_peaks, sosfiltfilt

raw = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(raw).hexdigest() == "7e1434f7b5d3ce0b52b99bbb48c14bcf5c6539f40a3ff642b38c828a23277cec"
data = np.frombuffer(raw, '<i2').reshape(51500, 8)
assert list(data.sum(0).astype('int16')) == [-8388,-17236,256,25386,-8601,7892,-32708,20190]
# CS12 had the smallest median absolute background / median detected peak.
signal = sosfiltfilt(butter(2, 30, fs=1000, btype='high', output='sos'), data[:, 3])
peaks = find_peaks(abs(signal), distance=95, height=np.percentile(abs(signal), 97))[0]
peaks = peaks[(peaks > 100) & (peaks < len(signal)-100)]
windows = signal[peaks[:, None] + np.arange(-24, 25)] / signal[peaks, None]
# Group by which side has the larger negative lobe, then by lobe depth.
# Pick a representative near the group median. Taper edges for superposition.
lines = ["// Derived from PhysioNet IAFDB 1.0.0, iaf1_ivc, Creare, ODC-By 1.0.",
         "// https://physionet.org/content/iafdb/1.0.0/ · regenerate with research/iaf_profiles.py",
         "// Right atrial morphology exemplars, assigned illustratively, no anatomical mapping.",
         "export const atrialShapes = ["]
left = windows[:, :24].min(1)
right = windows[:, 25:].min(1)
for side in (left < right, left >= right):
    indices = np.flatnonzero(side)
    for group in np.array_split(indices[np.argsort(np.minimum(left,right)[indices])], 3):
        distances = ((windows[group] - np.median(windows[group], axis=0))**2).sum(1)
        index = group[distances.argmin()]
        shape = windows[index] * np.clip((24 - abs(np.arange(-24,25))) / 6, 0, 1)
        assert abs(shape).max() == 1
        lines.append(f"  // Peak at {peaks[index]} ms, {len(group)} candidate windows")
        lines.append(f"  {np.rint(shape * 1000).astype(int).tolist()},")
lines.append("];")
Path('src/eps/atrial-shapes.js').write_text('\n'.join(lines) + '\n')
