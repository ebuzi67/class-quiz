"""한 파일 시험판: 그림, 글꼴, 코드를 HTML 하나에 모두 넣어요. 사용법: python3 tools/story-rail/build_try.py <나올 파일> [--page]
--page 는 비공개 시험판 쪽용(설치 단추와 오프라인 저장 없음). Firebase 설정은 넣지 않아요(이 기기에만 저장)."""
import sys, os, re, base64, json, glob
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../story-rail"); rd = lambda p: open(os.path.join(A, p), encoding="utf-8").read(); uri = lambda p, t: f"data:{t};base64," + base64.b64encode(open(os.path.join(A, p), "rb").read()).decode()
css = re.sub(r"url\(\.\./((?:img|fonts)/[^)]+)\)", lambda m: "url(" + uri(m[1], "image/webp" if m[1].startswith("img") else "font/woff2") + ")", rd("css/app.css"))
pics = {os.path.relpath(f, A + "/img")[:-5]: uri(os.path.relpath(f, A), "image/webp") for f in sorted(glob.glob(A + "/img/*/*.webp"))}
html = rd("index.html"); files = re.findall(r'script src="(js/[^"]+)"', html); html = re.sub(r"<script.*?</script>\n", "", html); html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)".*\n', "", html); html = re.sub(r'<meta name="referrer".*\n', "", html)
html = html.replace('<link rel="stylesheet" href="css/app.css">', "<style>" + css + "</style>"); js = "window.STORY_RAIL_FIREBASE = null; window.ASSETS = " + json.dumps(pics) + ";\n" + "\n".join(rd(f) for f in files)
html = html.replace("</body>", "<script>" + js.replace("</script", "<\\/script") + "</script>\n</body>"); open(sys.argv[1], "w", encoding="utf-8").write(html); print(sys.argv[1], len(html) // 1024, "KB")
