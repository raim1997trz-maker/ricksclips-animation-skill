#!/bin/bash
cd /home/user/egypt_build
python3 comp.py
cd parts && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i ../mix.wav -c:v copy -c:a aac -b:a 192k -shortest ../egypt_pyramid_worker.mp4 && cd ..
M=/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/tools/measure
(cd $M && python3 grade_metrics.py /home/user/egypt_build/egypt_pyramid_worker.mp4 --every 15 > /home/user/egypt_build/grade.json 2>/dev/null)
python3 $M/cam_track.py egypt_pyramid_worker.mp4 > cam_track.json 2>/dev/null
ffmpeg -y -loglevel error -i egypt_pyramid_worker.mp4 -vf scale=540:960 -c:v libx264 -crf 26 -preset fast -c:a aac -b:a 128k egypt_pyramid_worker_small.mp4
echo FINISHED
