#!/bin/bash
cd /home/user/cig_build
while ! grep -q ALLDONE world/render.log; do sleep 20; done
python3 comp.py
cd parts && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i ../mix.wav -c:v copy -c:a aac -b:a 192k -shortest ../smoking_history.mp4 && cd ..
ffmpeg -y -loglevel error -i smoking_history.mp4 -vf scale=540:-2 -c:v libx264 -crf 26 -c:a aac -b:a 128k smoking_history_small.mp4
ffmpeg -y -loglevel error -i smoking_history.mp4 -c:v libx264 -crf 20 -preset slow -c:a copy smoking_history_share.mp4
M=/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/tools/measure
python3 $M/cam_track.py smoking_history.mp4 > cam_track.json 2>/dev/null
(cd $M && python3 grade_metrics.py /home/user/cig_build/smoking_history.mp4 --every 15 > /home/user/cig_build/grade.json 2>/dev/null)
echo FINISHED
