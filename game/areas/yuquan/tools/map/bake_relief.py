"""Project a public 1-arc-second SRTM tile into the game's metre grid.

Run from game/. Uses the same local rotation and datum as bake_map.py.
No online elevation requests are made by the game.
"""
import gzip
import json
import math
import struct
from urllib.request import Request, urlopen
from bake_map import REF, DATA, ORIGIN, AXIS, METRES

SOURCE = "https://s3.amazonaws.com/elevation-tiles-prod/skadi/N30/N30E120.hgt.gz"
PATH = REF / "N30E120.hgt.gz"
GRID = 30
X0, Z0 = -2370, -2610
WIDTH, DEPTH = 180, 171

def bake():
    REF.mkdir(exist_ok=True)
    raw = PATH.read_bytes() if PATH.exists() else urlopen(
        Request(SOURCE, headers={"User-Agent": "Yuquan game topography/1.0"}), timeout=90).read()
    samples = gzip.decompress(raw)
    assert len(samples) == 2 * 3601 ** 2
    if not PATH.exists():
        PATH.write_bytes(raw)

    def read(i, j):
        return struct.unpack_from(">h", samples, 2 * (3601 * j + i))[0]

    sa, ca = math.sin(AXIS), math.cos(AXIS)

    def height(x, z):
        lon = ORIGIN[0] + (x * sa + z * ca) / METRES[0]
        lat = ORIGIN[1] + (x * ca - z * sa) / METRES[1]
        u, v = (lon - 120) * 3600, (31 - lat) * 3600
        i, j = int(u), int(v)
        assert 0 <= i < 3600 and 0 <= j < 3600
        h = sum(read(i+a, j+b) * (1-abs(i+a-u)) * (1-abs(j+b-v))
                for a in (0, 1) for b in (0, 1))
        return round(h)

    data = [height(X0+i*GRID, Z0+j*GRID) for j in range(DEPTH) for i in range(WIDTH)]
    assert -50 < min(data) < 50 and 135 < max(data) < 600
    DATA.mkdir(exist_ok=True)
    content = dict(source=SOURCE, credit="Mapzen Terrain Tiles · SRTM terrain data courtesy of the U.S. Geological Survey",
                   x=X0, z=Z0, step=GRID, width=WIDTH, depth=DEPTH, samples=data)
    (DATA / "relief.json").write_text(json.dumps(content, separators=(",", ":"), ensure_ascii=False), encoding="utf8")
    print(f"{WIDTH}×{DEPTH}, {GRID}m cell. Range {min(data)}..{max(data)} m.")

if __name__ == "__main__":
    bake()
