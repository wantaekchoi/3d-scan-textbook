# 예제 영상 만들기

```sh
cd make && npm i && node render.mjs walk <출력 폴더> 240
```

`walk`는 옆으로 걸으면서 찍은 영상이고 `turn`은 제자리에서 돌면서 찍은 영상입니다. macOS에서만 실행되며 Node 20.19 이상과 Chrome, ffmpeg가 필요합니다. 실행하면 출력 폴더에 `walk.mp4`와 카메라의 실제 위치를 기록한 `walk-정답.json`이 생성됩니다.

전시실의 구성과 실제 영상과의 차이는 [교재 부록](https://wantaekchoi.github.io/3d-scan-textbook/#made)에서 설명합니다. 이 폴더에 있는 `walk.mp4`와 `turn.mp4`는 부록에 넣기 위해 용량을 줄인 영상입니다.

## 그림 1-1

교재의 그림 1-1은 [three.js](https://threejs.org)로 그린 3D 장면입니다. 장면은 `parallax.mjs`에 있습니다. 수정한 뒤 이 폴더에서 `npm install`과 `npm run parallax`를 실행하면 교재가 읽는 `parallax.js`가 다시 생성됩니다.
