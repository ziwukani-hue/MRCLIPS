
import json
import sys
from pathlib import Path

from faster_whisper import WhisperModel


def transcribe(video_path: str):
    path = Path(video_path)

    if not path.is_file():
        raise FileNotFoundError(f"Video not found: {path}")

    print("Loading accurate speech recognition model...", file=sys.stderr)

    model = WhisperModel(
        "base",
        device="cpu",
        compute_type="int8",
        cpu_threads=4,
        num_workers=1,
    )

    segments, info = model.transcribe(
        str(path),
        beam_size=5,
        vad_filter=True,
        word_timestamps=False,
        condition_on_previous_text=True,
    )

    results = []

    for segment in segments:
        results.append({
            "start": round(segment.start, 3),
            "end": round(segment.end, 3),
            "text": segment.text.strip(),
        })

    return {
        "success": True,
        "model": "base",
        "language": info.language,
        "language_probability": info.language_probability,
        "segments": results,
    }


if __name__ == "__main__":
    try:
        if len(sys.argv) < 2:
            raise ValueError("Please provide a video file path.")

        result = transcribe(sys.argv[1])
        print(json.dumps(result, ensure_ascii=False))

    except Exception as error:
        print(json.dumps({
            "success": False,
            "error": str(error),
        }), file=sys.stdout)
        sys.exit(1)