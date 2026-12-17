# 별사탕 점프랜드 QR 그림 만들기 (시작 화면 오른쪽 아래에 나와요)
# 사용법: python3 tools/jumpland/make_qr.py jumpland/icons/qr.png
# 필요: pip install qrcode pillow
import sys
import qrcode

URL = 'https://ebuzi67.github.io/class-quiz/jumpland/'
NAVY = (43, 45, 92)
CREAM = (255, 232, 163)

qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=1, border=2)
qr.add_data(URL)
qr.make(fit=True)
# 한 칸 = 1픽셀로 작게 만들고, 화면에서는 CSS로 또렷하게(픽셀 그대로) 키워요.
img = qr.make_image(fill_color=NAVY, back_color=CREAM).convert('RGB')
img.save(sys.argv[1])
print(URL, img.size)
