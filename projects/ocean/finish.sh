#!/bin/bash
cd /home/user/ocean_build
until grep -q ALLDONE world/render.log; do sleep 20; done
python3 comp.py puppets
python3 comp.py
cd parts && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i ../mix.wav -c:v copy -c:a aac -b:a 192k -shortest ../no_oceans_raw.mp4 && cd ..
# no brightening eq here: the Rick-density tone is done in comp.py (rick_tone)
ffmpeg -y -loglevel error -i no_oceans_raw.mp4 -vf "unsharp=3:3:0.3" -c:v libx264 -crf 15 -preset medium -c:a copy no_oceans.mp4
ffmpeg -y -loglevel error -i no_oceans.mp4 -c:v libx264 -crf 20 -preset slow -c:a copy no_oceans_share.mp4
M=/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/tools/measure
python3 $M/cam_track.py no_oceans.mp4 > cam_track.json 2>/dev/null
(cd $M && python3 grade_metrics.py /home/user/ocean_build/no_oceans.mp4 --every 15 > /home/user/ocean_build/grade.json 2>/dev/null)
echo FINISHED
