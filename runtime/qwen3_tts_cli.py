# -*- coding: utf-8 -*-
"""Qwen3-TTS 命令行适配（CustomVoice）。

由 whale-liver 的 command TTS 后端调用：合成一句话为 wav，再交回 say.py 播放。
模型在进程启动时加载；每次调用是独立进程（后续可换成常驻服务压掉加载耗时）。

用法：
  python qwen3_tts_cli.py --model <本地目录或模型id> --text "..." \
      --speaker Vivian --language Chinese --out <out.wav> [--instruct "..."] [--device cuda:0]

文本也可走 stdin（不传 --text 时读取 stdin）。
最后一行输出 JSON：{"ok": true, "path": "...", "sr": 24000, "ms": 1234}
"""
import argparse
import json
import os
import sys
import time


def emit(payload, code=0):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()
    sys.exit(code)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True, help="本地模型目录或 HF/ModelScope id")
    ap.add_argument("--text", default="")
    ap.add_argument("--speaker", default="Vivian")
    ap.add_argument("--language", default="Chinese")
    ap.add_argument("--instruct", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--device", default="cuda:0")
    ap.add_argument("--attn", default="sdpa")
    ap.add_argument("--list-speakers", action="store_true")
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

    if args.list_speakers:
        emit({
            "ok": True,
            "speakers": model.get_supported_speakers(),
            "languages": model.get_supported_languages(),
        })
        return

    text = args.text.strip()
    if not text:
        text = sys.stdin.read().strip()
    if not text:
        emit({"ok": False, "error": "没有要合成的文本"}, 2)

    started = time.time()
    wavs, sr = model.generate_custom_voice(
        text=text,
        language=args.language,
        speaker=args.speaker,
        instruct=args.instruct or None,
    )
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    sf.write(args.out, wavs[0], sr)
    emit({"ok": True, "path": args.out, "sr": sr, "ms": int((time.time() - started) * 1000)})


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:  # noqa: BLE001
        emit({"ok": False, "error": str(exc)[:400]}, 3)
