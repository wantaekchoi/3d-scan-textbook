# 영상에서 뽑은 사진이나 직접 찍은 사진으로 카메라 위치를 계산하고 결과를 그림으로 그립니다.
#   python solve.py walk.mp4                 결과: walk 폴더와 walk/check.png
#   python solve.py a.mp4 b.mp4 --out trail  영상 여러 개를 찍은 순서대로 이을 때
#   python solve.py photos --out room        photos 폴더에 있는 사진(jpg, png)으로 계산할 때
#   python solve.py walk.mp4 --focal 0.73    초점거리를 알고 있을 때(사진의 긴 변 길이로 나눈 값)
#   python solve.py walk.mp4 --near 20       앞뒤 20장끼리만 비교할 때(똑같은 문이나 기둥이 반복되는 곳)
import argparse, shutil, subprocess, sys
from pathlib import Path
import numpy as np, pycolmap
from PIL import Image, ImageDraw, ImageOps


def angle(centers, p):
    """점 p를 본 시선 사이의 가장 큰 각도(도)"""
    d = centers - p
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    return np.degrees(np.arccos(np.clip((d @ d.T).min(), -1, 1)))


def draw(images, points, colors, path):
    """TOP은 위에서 본 그림, SIDE는 옆에서 본 그림이고 빨간 점이 카메라입니다. ORDER는 사진 순서(가로)대로 앞으로 간 거리(세로)입니다."""
    C = np.array([i.projection_center() for i in images])
    up = -np.mean([i.cam_from_world().rotation.matrix()[1] for i in images], axis=0)   # 카메라의 위쪽을 실제 위쪽으로 봅니다
    up /= np.linalg.norm(up)
    walk = np.linalg.svd(C - C.mean(0))[2][0]                                          # 가장 길게 움직인 방향이 가로축
    walk -= up * (walk @ up)
    walk /= np.linalg.norm(walk)
    if walk @ (C[-1] - C[0]) < 0:
        walk = -walk
    axes = np.array([walk, np.cross(up, walk), up])
    p, c = (points - C.mean(0)) @ axes.T, (C - C.mean(0)) @ axes.T
    lo, hi = np.minimum(np.percentile(p, 3, axis=0), c.min(0)), np.maximum(np.percentile(p, 97, axis=0), c.max(0))
    N = 800
    k, mid = (N - 80) / (hi - lo).max(), (lo + hi) / 2
    im = Image.new("RGB", (3 * N, N), (18, 18, 18))
    d = ImageDraw.Draw(im)
    for n, v in enumerate((1, 2)):
        at = lambda q: (N * n + N / 2 + (q[0] - mid[0]) * k, N / 2 - (q[v] - mid[v]) * k)
        for q, color in zip(p, colors):
            x, y = at(q)
            if N * n < x < N * (n + 1):
                d.point((x, y), tuple(int(a) for a in color))
        for q in c:
            x, y = at(q)
            d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(255, 40, 30))
    order = [int(i.name[:4]) for i in images]
    first, last = order[0], max(order[-1], order[0] + 1)
    s = (c[:, 0] - c[:, 0].min()) / max(np.ptp(c[:, 0]), 1e-9)
    for n, v in zip(order, s):
        x, y = 2 * N + 60 + (n - first) / (last - first) * (N - 120), N - 60 - v * (N - 140)
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(255, 40, 30))
    for n, t in enumerate(("TOP", "SIDE", "ORDER  (x: photo, y: distance)")):
        d.text((N * n + 20, 14), t, fill=(200, 200, 200), font_size=30)
        d.line((N * n, 0, N * n, N), fill=(90, 90, 90))
    im.save(path)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("source", type=Path, nargs="+", help="영상 파일이나 사진 폴더")
    a.add_argument("--fps", type=float, default=5, help="1초에 뽑을 사진 수")
    a.add_argument("--focal", type=float, help="초점거리 / 사진의 긴 변")
    a.add_argument("--near", type=int, help="앞뒤 몇 장까지 비교할지")
    a.add_argument("--out", type=Path, help="결과 폴더")
    a = a.parse_args()
    missing = [str(v) for v in a.source if not v.exists()]
    if missing:
        sys.exit("파일이나 폴더를 찾을 수 없습니다: " + ", ".join(missing))
    out = a.out or Path(a.source[0].stem + ("-3d" if a.source[0].is_dir() else ""))
    if out.exists():
        sys.exit(f"{out} 폴더가 이미 있습니다. 지우거나 --out 으로 다른 이름을 주세요.")
    photos = {v: sorted(f for f in v.iterdir() if f.suffix.lower() in (".jpg", ".jpeg", ".png")) for v in a.source if v.is_dir()}
    empty = [str(v) for v, files in photos.items() if not files]
    if empty:
        sys.exit("폴더에 jpg나 png 사진이 없습니다: " + ", ".join(empty))
    if len(photos) < len(a.source) and not shutil.which("ffmpeg"):
        sys.exit("ffmpeg를 찾을 수 없습니다. 교재 1.2절을 보고 설치한 뒤 다시 실행해 주세요.")
    images = out / "images"
    images.mkdir(parents=True)
    for source in a.source:
        first = len(list(images.iterdir())) + 1
        for n, f in enumerate(photos.get(source, []), first):
            ImageOps.exif_transpose(Image.open(f)).convert("RGB").save(images / f"{n:04d}.jpg", quality=95)
        if source not in photos:
            subprocess.run(["ffmpeg", "-v", "error", "-i", str(source), "-vf", f"fps={a.fps}", "-q:v", "2", "-start_number", str(first), str(images / "%04d.jpg")], check=True)
    names = sorted(images.iterdir())
    if len({Image.open(f).size for f in names}) > 1:
        shutil.rmtree(out)
        sys.exit("사진의 크기나 방향이 서로 다릅니다. 같은 카메라로 같은 방향으로 찍은 것만 넣어 주세요.")
    reader = pycolmap.ImageReaderOptions()
    options = pycolmap.IncrementalPipelineOptions()
    if a.focal:
        w, h = Image.open(names[0]).size
        reader.camera_model = "SIMPLE_RADIAL"
        reader.camera_params = f"{a.focal * max(w, h)},{w / 2},{h / 2},0"
        options.ba_refine_focal_length = False
    db, sparse = out / "database.db", out / "sparse"
    sparse.mkdir()
    pycolmap.extract_features(db, images, camera_mode=pycolmap.CameraMode.SINGLE, reader_options=reader)
    if a.near:
        pairs = pycolmap.SequentialPairingOptions()
        pairs.overlap, pairs.quadratic_overlap = a.near, False
        pycolmap.match_sequential(db, pairing_options=pairs)
    else:
        pycolmap.match_exhaustive(db)
    maps = pycolmap.incremental_mapping(db, images, sparse, options=options)
    if not maps:
        sys.exit("카메라 위치를 계산하지 못했습니다. 걸으면서 다시 촬영해야 합니다.")
    best = max(maps, key=lambda i: maps[i].num_reg_images())
    m = maps[best]
    # 결과가 여러 개면 Brush가 작은 것을 읽을 수 있어서 가장 큰 것만 남깁니다
    shutil.rmtree(sparse)
    (sparse / "0").mkdir(parents=True)
    m.write(sparse / "0")
    used = sorted((i for i in m.images.values() if i.has_pose), key=lambda i: i.name)
    center = {i.image_id: i.projection_center() for i in used}
    P = list(m.points3D.values())
    angles = [angle(np.array([center[e.image_id] for e in p.track.elements]), p.xyz) for p in P]
    cam = next(iter(m.cameras.values()))
    draw(used, np.array([p.xyz for p in P]), [p.color for p in P], out / "check.png")
    print(f"\n등록된 사진 수: {len(names)}장 중 {len(used)}장" + (f" (결과가 {len(maps)}개로 나뉘어 가장 큰 것만 남겼습니다)" if len(maps) > 1 else ""))
    print(f"사진 한 장당 점 개수: {len(P) / len(used):.0f}개")
    print(f"재투영 오차: {m.compute_mean_reprojection_error():.2f}픽셀")
    print(f"삼각측량 각도: {np.median(angles):.0f}도")
    print(f"초점거리: {cam.params[0] / max(cam.width, cam.height):.2f}")
    print(f"그림: {out / 'check.png'}")


if __name__ == "__main__":
    main()
