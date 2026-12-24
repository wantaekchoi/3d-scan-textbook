# 예제 영상 만들기

```sh
cd make && npm i && node render.mjs walk <출력 폴더> 240
```

`walk` 는 옆으로 걸으며 찍은 영상, `turn` 은 제자리에서 돌며 찍은 영상입니다. 맥에서만 돌아가고, Node 20.19 이상과 Chrome, ffmpeg가 깔려 있어야 합니다. 출력 폴더에는 `walk.mp4` 와 함께 카메라가 실제로 있던 자리를 적은 `walk-정답.json` 이 생깁니다.

전시실을 어떻게 지었고 무엇이 진짜 영상과 다른지는 [교재 끝의 덧붙임](https://wantaekchoi.github.io/3d-scan-textbook/#made)에 적었습니다. 이 폴더의 `walk.mp4` 와 `turn.mp4` 는 거기서 보여 주려고 줄인 것입니다.
