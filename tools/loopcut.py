# Find the lightning flashes in the loop take, to start and end the loop on one. python tools/loopcut.py raw.mp4
import subprocess, sys, numpy as np
W, H, F = 160, 100, 60
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32).mean((1, 2)); d = np.diff(v)
print(len(v), 'frames'); print(*[f'flash at frame {i + 1} ({(i + 1) / F:.3f}s) brightness {v[i]:.0f} -> {v[i + 1]:.0f}' for i in range(len(d)) if d[i] > 6], sep='\n')
