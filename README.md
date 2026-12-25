# 영상과 사진으로 3D 만들기

**교재 읽기: <https://wantaekchoi.github.io/3d-scan-textbook/>**

카메라로 찍은 영상이나 사진을 가우시안 스플래팅으로 3D로 만드는 방법을 설명하는 한국어 교재입니다. 1장에서 예제 영상으로 처음부터 끝까지 따라 해 보고 2장부터는 촬영 방법과 중간 결과를 확인하는 방법, 결과가 잘못되었을 때 원인을 찾는 방법을 다룹니다. 저장소를 내려받아 `index.html`을 열면 인터넷 없이도 읽을 수 있습니다.

`solve.py`는 영상에서 뽑은 사진이나 직접 찍은 사진으로 카메라 위치를 계산하고 결과를 그림으로 그리는 프로그램입니다. ffmpeg와 파이썬이 필요하고 설치 순서는 교재 1.2절에 있습니다.

```
pip install pycolmap numpy pillow
python solve.py make/walk.mp4
```

[전시실](https://wantaekchoi.github.io/3d-scan-textbook/ex1/3d.html?noanim), [거리](https://wantaekchoi.github.io/3d-scan-textbook/ex2/3d.html?noanim), [시간을 멈춘 횡단보도](https://wantaekchoi.github.io/3d-scan-textbook/ex2/stop-3d.html?noanim)의 완성된 3D는 브라우저에서 볼 수 있습니다.

예제 영상은 모두 코드로 만든 가상 공간에서 촬영했습니다. 전시실을 만드는 코드는 [`make`](make) 폴더에 있습니다.
