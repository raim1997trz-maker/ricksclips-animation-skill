#!/bin/bash
cd /home/user/egypt_build
while ! grep -q ALLDONE world/rerender.log; do sleep 20; done
python3 comp.py puppets 2 9 11
python3 comp.py
cd parts && ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i ../mix.wav -c:v copy -c:a aac -b:a 192k -shortest ../egypt_pyramid_worker.mp4 && cd ..
python3 /tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/tools/measure/cam_track.py egypt_pyramid_worker.mp4 > cam_track.json 2>/dev/null
echo FINISHED
