# THE HIDDEN FILES

A local studio for documentary episodes made from real archive film. Free tools only: FFmpeg, OpenCV, Skia, Kokoro (voice), Whisper (checks).

    pip install numpy scipy opencv-python-headless skia-python onnxruntime kokoro-onnx soundfile faster-whisper
    python main.py topics        rank the topic database
    python main.py run           produce the next episode, or resume
    python main.py status

| Folder | Content |
|---|---|
| `EPISODE_nnn/` | finished episode: script, video, voice, subtitles, thumbnail, reports |
| `projects/` | working files of each episode |
| `footage/` | list of films, licences, shot times. The films themselves are downloaded from the listed pages into `footage/source/` and are not in git |
| `topics_database/` | more than 100 scored subjects |
| `agents/` | code of each stage |
| `BRIEF.md` | instructions for the research and writing stages |

Research and scriptwriting need an agent such as Claude Code; the other stages run without one. Nothing is uploaded automatically.
