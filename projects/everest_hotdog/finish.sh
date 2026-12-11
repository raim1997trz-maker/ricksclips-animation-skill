set -e
rm -f bg/seg_cache.pkl bg/place_cache.pkl
python3 stage_compose.py 2>&1 | grep -E "^shot" 
python3 render.py 2>&1 | grep -E "rendered|total|Error|Traceback"
python3 audio.py
ffmpeg -y -loglevel error -f concat -safe 0 -i parts/list.txt -i mix.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart everest_hotdog_short.mp4
echo DONE
