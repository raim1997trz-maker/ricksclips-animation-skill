cd /home/user/bubble_build/chars && python3 -c "
h=open('_head.mjs').read().replace('%%PROPS%%',open('_props.mjs').read())
open('acting_bubble.mjs','w').write(h+'\n'+open('_acts1.mjs').read()+'\n'+open('_acts2.mjs').read())"
