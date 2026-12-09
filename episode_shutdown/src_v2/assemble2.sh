set -e
cd /tmp/claude-0/s/999541180048/scratchpad/ep
O=/home/user/ricksclips-animation-skill/episode_shutdown
mkdir -p $O
ffmpeg -loglevel error -y -framerate 30 -i frames/f%05d.jpg -i full_mix.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 21 -preset medium -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5:LRA=11 -shortest -movflags +faststart $O/I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN_v2.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 $O/I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN_v2.mp4
