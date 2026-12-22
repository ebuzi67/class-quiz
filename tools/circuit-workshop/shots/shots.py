"""화면 사진 만들기 2/2: 저장한 HTML을 그림으로 그린다(WeasyPrint). 브라우저가 아니라서 움직임과 흐림 효과는 없다.
사용법: python3 shots.py <폴더>   (pip install weasyprint pymupdf)"""
import sys, glob, os, logging; from concurrent.futures import ProcessPoolExecutor
logging.disable(logging.CRITICAL)
def one(f):
    import weasyprint, pymupdf
    pdf = weasyprint.HTML(f).write_pdf(); d = pymupdf.open("pdf", pdf); d[0].get_pixmap(dpi=96).save(f[:-5] + ".png"); return os.path.basename(f), len(d)
if __name__ == "__main__":
    fs = sorted(glob.glob(sys.argv[1] + "/*.html"))
    with ProcessPoolExecutor(4) as ex:
        for n, k in ex.map(one, fs):
            if k != 1: print(n, "쪽 수", k)
