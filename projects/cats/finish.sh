#!/bin/bash
cd /home/user/cat_build
until grep -q ALLDONE world/render.log; do sleep 20; done
python3 comp.py puppets
python3 audio_cat.py
python3 comp.py
cd parts && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i ../mix.wav -c:v copy -c:a aac -b:a 192k -shortest ../cat_raw.mp4 && cd ..
# no brightening eq here: the Rick-density tone is done in comp.py (rick_tone)
ffmpeg -y -loglevel error -i cat_raw.mp4 -vf "unsharp=3:3:0.3" -c:v libx264 -crf 15 -preset medium -c:a copy cat.mp4
ffmpeg -y -loglevel error -i cat.mp4 -c:v libx264 -crf 20 -preset slow -c:a copy cat_share.mp4
M=/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/tools/measure
python3 $M/cam_track.py cat.mp4 > cam_track.json 2>/dev/null
(cd $M && python3 grade_metrics.py /home/user/cat_build/cat.mp4 --every 15 > /home/user/cat_build/grade.json 2>/dev/null)
echo FINISHED
