#!/usr/bin/env python3
"""Rastreia o rosto principal num trecho de vídeo (para reenquadrar 16:9 -> 9:16).

uso: face_track.py <video> <inicio_s> <fim_s> <saida.json> [fps]
saída: {"width": W, "height": H, "points": [{"t": s_relativo, "cx": 0..1, "cy": 0..1, "fw": 0..1}]}
Sem rosto num instante, o ponto não entra (quem chama mantém a última posição).
Código 3 = OpenCV ausente (quem chama instala opencv-python-headless ou usa o centro).
"""
import json
import sys

try:
    import cv2  # type: ignore
    if not hasattr(cv2, "CascadeClassifier"):  # OpenCV 5 tirou o Haar do pacote principal: precisa do 4.x
        raise ImportError("cv2 sem CascadeClassifier (OpenCV 5)")
except Exception as e:  # noqa: BLE001
    sys.stderr.write("opencv ausente: %s\n" % e)
    sys.exit(3)


def main() -> int:
    if len(sys.argv) < 5:
        sys.stderr.write(__doc__ or "")
        return 2
    video, start, end, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    fps = float(sys.argv[5]) if len(sys.argv) > 5 else 3.0
    cap = cv2.VideoCapture(video)
    if not cap.isOpened():
        sys.stderr.write("não abriu o vídeo\n")
        return 1
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    profile = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_profileface.xml")
    points = []
    t = start
    step = 1.0 / max(0.5, fps)
    scale = 480.0 / max(1, w)
    # busca UMA vez e lê em sequência (buscar a cada amostra num H.264 longo custava ~4 s por quadro)
    cap.set(cv2.CAP_PROP_POS_MSEC, max(0.0, start) * 1000.0)
    while t <= end:
        frame = None
        while True:
            if not cap.grab():
                break
            pos = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0
            if pos + 1e-3 >= t:
                ok, frame = cap.retrieve()
                if ok:
                    t = max(t, pos)
                break
        if frame is None:
            break
        small = cv2.resize(frame, (int(w * scale), int(h * scale)))
        gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
        minsz = max(18, int(small.shape[0] * 0.07))
        faces = list(cascade.detectMultiScale(gray, 1.15, 5, minSize=(minsz, minsz)))
        if not faces:
            faces = list(profile.detectMultiScale(gray, 1.15, 5, minSize=(minsz, minsz)))
        if faces:
            # o maior rosto é quem está em destaque (quem fala, na maioria dos cortes)
            x, y, fw, fh = max(faces, key=lambda f: f[2] * f[3])
            points.append({
                "t": round(t - start, 3),
                "cx": round((x + fw / 2.0) / small.shape[1], 4),
                "cy": round((y + fh / 2.0) / small.shape[0], 4),
                "fw": round(fw / float(small.shape[1]), 4),
            })
        t += step
    cap.release()
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"width": w, "height": h, "points": points}, f)
    return 0


if __name__ == "__main__":
    sys.exit(main())
