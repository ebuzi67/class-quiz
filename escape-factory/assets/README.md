# 그림 넣는 곳

이 폴더에 아래 그림(webp)을 넣으면 앱이 바로 그 그림을 써요. 없으면 코드로 그린 대체 그림이 보여요.

| 파일 | 내용 | 크기 |
|---|---|---|
| factory.webp | 공장 전체 배경 | 1536×1024 |
| room-order.webp | 순서 자물쇠 방 | 1536×1024 |
| room-pixel.webp | 픽셀 자물쇠 방 | 1536×1024 |
| room-loop.webp | 반복 자물쇠 방(컨베이어 7칸) | 1536×1024 |
| room-bug.webp | 버그 자물쇠 방 | 1536×1024 |
| kobi.webp | 코비 로봇(투명 배경) | 자유 |
| key.webp | 기본 열쇠 조각(투명 배경) | 자유 |
| vault.webp | 2층 비밀 금고 배경(도전 문제 지도, 가운데 아래 금고 문) | 1536×1024 |
| key2.webp | 도전 열쇠 조각(하늘색 수정, 투명 배경, key.webp와 같은 모양) | 자유 |

PNG가 있으면 이름을 위처럼 바꿔 한 폴더에 두고 아래를 돌리면 webp로 바꿔서 여기에 넣어 줘요.

    python3 tools/escape-factory/convert_assets.py <png 폴더>

공장·금고 그림의 문 자리가 다르면 `js/levels.js`의 `spot`(가로 %, 세로 %)과 `EXIT_SPOT`을 고쳐요.
