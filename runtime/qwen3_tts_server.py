# -*- coding: utf-8 -*-
"""Qwen3-TTS 常驻服务（CustomVoice）。

进程启动时只加载一次模型，之后反复合成，避免每条弹幕冷启动重复加载。
本机回环监听：GET /health，POST /tts。

/tts 请求 JSON: {"text", "speaker", "language", "instruct"}
响应 JSON: {"ok": true, "sr": 24000, "wav_b64": "...", "ms": 123}
"""
import argparse
import base64
import io
import json
import sys
import threading
import time


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8799)
    ap.add_argument("--device", default="cuda:0")
    ap.add_argument("--attn", default="sdpa")
    args = ap.parse_args()

    import torch
    import soundfile as sf
    from qwen_tts import Qwen3TTSModel

    use_cuda = args.device.startswith("cuda") and torch.cuda.is_available()
    device = args.device if use_cuda else "cpu"
    dtype = torch.bfloat16 if use_cuda else torch.float32

    model = Qwen3TTSModel.from_pretrained(
        args.model,
        device_map=device,
        dtype=dtype,
        attn_implementation=args.attn,
    )
    lock = threading.Lock()

    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, * _args):
            return

        def _json(self, obj, code=200):
            data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == "/health":
                self._json({"ok": True, "loaded": True})
            else:
                self._json({"ok": False, "error": "not found"}, 404)

        def do_POST(self):
            if self.path != "/tts":
                self._json({"ok": False, "error": "not found"}, 404)
                return
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length else b"{}"
            try:
                req = json.loads(body or b"{}")
            except Exception:
                self._json({"ok": False, "error": "bad json"}, 400)
                return

            text = str(req.get("text", "")).strip()
            if not text:
                self._json({"ok": False, "error": "empty text"}, 400)
                return
            speaker = req.get("speaker") or "Vivian"
            language = req.get("language") or "Chinese"
            instruct = req.get("instruct") or None

            started = time.time()
            try:
                with lock:
                    wavs, sr = model.generate_custom_voice(
                        text=text,
                        language=language,
                        speaker=speaker,
                        instruct=instruct,
                    )
                buf = io.BytesIO()
                sf.write(buf, wavs[0], sr, format="WAV")
                b64 = base64.b64encode(buf.getvalue()).decode("ascii")
                self._json({
                    "ok": True,
                    "sr": sr,
                    "wav_b64": b64,
                    "ms": int((time.time() - started) * 1000),
                })
            except Exception as exc:  # noqa: BLE001
                self._json({"ok": False, "error": str(exc)[:400]}, 500)

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Qwen3-TTS server ready on http://{args.host}:{args.port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(exc)[:400]}, ensure_ascii=False), flush=True)
        sys.exit(3)
