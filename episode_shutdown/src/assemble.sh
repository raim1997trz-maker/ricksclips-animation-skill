set -e
cd /tmp/claude-0/s/999541180048/scratchpad/ep
O=/home/user/ricksclips-animation-skill/episode_shutdown
mkdir -p $O
# rest of film video (no audio)
ffmpeg -loglevel error -y -framerate 30 -i frames/f%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 19 -preset medium rest.mp4
# hook video stream only
ffmpeg -loglevel error -y -i /home/user/ricksclips-animation-skill/teaser_out/shut_down_game_hook_EN.mp4 -an -c:v libx264 -pix_fmt yuv420p -crf 19 -r 30 hook_v.mp4
printf "file 'hook_v.mp4'\nfile 'rest.mp4'\n" > list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i list.txt -c copy video_only.mp4
ffmpeg -loglevel error -y -i video_only.mp4 -i full_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af loudnorm=I=-14:TP=-1.5:LRA=11 -shortest -movflags +faststart $O/I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 $O/I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN.mp4
