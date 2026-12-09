set -e
cd /tmp/claude-0/s/999541180048/scratchpad/cr
ffmpeg -loglevel error -y -framerate 30 -i frames/f%05d.jpg -i full_mix.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 21 -preset medium -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5:LRA=11 -shortest -movflags +faststart /home/user/ricksclips-animation-skill/episode_creatures/8_Creatures_That_Arent_In_The_Game_Yet_EN.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 /home/user/ricksclips-animation-skill/episode_creatures/8_Creatures_That_Arent_In_The_Game_Yet_EN.mp4
