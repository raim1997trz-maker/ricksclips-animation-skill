set -e
cd /tmp/claude-0/s/999541180048/scratchpad/el
O=/home/user/ricksclips-animation-skill/episode_elevator
mkdir -p $O
ffmpeg -loglevel error -y -framerate 30 -i frames/f%05d.jpg -i full_mix.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 21 -preset medium -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5:LRA=11 -shortest -movflags +faststart $O/I_Rode_An_Elevator_That_Goes_Nowhere_EN.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 $O/I_Rode_An_Elevator_That_Goes_Nowhere_EN.mp4
