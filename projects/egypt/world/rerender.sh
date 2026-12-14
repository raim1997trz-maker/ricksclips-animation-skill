#!/bin/bash
cd /home/user/egypt_build/world
python3 egypt3d.py --scenes 9 --res 75 --samples 24 --out plates 2>&1 | grep -E "^scene|Error:|Traceback"
for s in 2 11; do rm -rf plates_anim/$(printf %02d $s); python3 egypt3d.py --scenes $s --res 45 --samples 8 --out plates_anim --anim 2>&1 | grep -E "^anim|Error:|Traceback"; done
echo ALLDONE
