"""한 파일 시험판: 그림, 글꼴, 코드를 HTML 하나에 모두 넣어요. 사용법: python3 tools/story-rail/build_try.py <나올 파일> [--page]
--page 는 비공개 시험판 쪽용(try.js를 넣어 자란 기찻길을 구경하게 해요. 설치, 인쇄, 오프라인은 없음). Firebase 설정은 넣지 않아요(이 기기에만 저장)."""
import sys, os, re, base64, json, glob
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../story-rail"); rd = lambda p: open(os.path.join(A, p), encoding="utf-8").read(); uri = lambda p, t: f"data:{t};base64," + base64.b64encode(open(os.path.join(A, p), "rb").read()).decode()
css = rd("css/app.css"); seen = {}  # 같은 그림은 한 번만 넣고 이름으로 불러요
def once(m): seen.setdefault(m[1], f"--p{len(seen)}"); return f"var({seen[m[1]]})"
css = re.sub(r"url\(\.\./(fonts/[^)]+)\)", lambda m: "url(" + uri(m[1], "font/woff2") + ")", css); css = re.sub(r"url\(\.\./(img/[^)]+)\)", once, css); css = ":root {" + "".join(f"{v}: url({uri(k, 'image/webp')}); " for k, v in seen.items()) + "}\n" + css
pics = {os.path.relpath(f, A + "/img")[:-5]: uri(os.path.relpath(f, A), "image/webp") for f in sorted(glob.glob(A + "/img/*/*.webp"))}
html = rd("index.html"); files = re.findall(r'script src="(js/[^"]+)"', html); html = re.sub(r"<script.*?</script>\n", "", html); html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)".*\n', "", html); html = re.sub(r'<meta name="referrer".*\n', "", html)
html = html.replace('<link rel="stylesheet" href="css/app.css">', "<style>" + css + "</style>"); js = "window.STORY_RAIL_FIREBASE = null; window.ASSETS = " + json.dumps(pics) + ";\n" + "\n".join(rd(f) for f in files)
if "--page" in sys.argv: js = js.replace("\n" + rd("js/app.js"), "\n" + open(os.path.join(A, "../tools/story-rail/try.js"), encoding="utf-8").read() + "\n" + rd("js/app.js")); html = html.replace("</title>", '</title>\n<meta name="claude:search" content="초등 독서 기록 앱의 시험판. 책 한 권을 기록하면 연필로 그린 기찻길이 한 칸 자라고, 어른이 도장을 찍으면 색이 칠해진다. 치비 기관사가 모는 기차를 타고 읽은 책을 돌아보고, 다섯 권마다 역이 생긴다.">')
html = html.replace("</body>", "<script>" + js.replace("</script", "<\\/script") + "</script>\n</body>"); open(sys.argv[1], "w", encoding="utf-8").write(html); print(sys.argv[1], len(html) // 1024, "KB")
