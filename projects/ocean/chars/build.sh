cd /home/user/ocean_build/chars && python3 -c "
h=open('_head.mjs').read().replace('%%PROPS%%',open('_props.mjs').read()+'\n'+open('_fx.mjs').read())
open('acting_ocean.mjs','w').write(h+'\n'+open('_helpers.mjs').read()+'\n'+open('_acts.mjs').read())"
