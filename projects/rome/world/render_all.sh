#!/bin/bash
cd /home/user/rome_build/world
for s in 1 2 3 4 5 6 7 8 9 10 11; do python3 rome3d.py --scenes $s --res 75 --samples 24 --out plates 2>&1 | grep -E "^scene|Error:|Traceback"; done
for s in 1 2 3 4 5 10; do python3 rome3d.py --scenes $s --res 45 --samples 8 --out plates_anim --anim 2>&1 | grep -E "^anim|Error:|Traceback"; done
echo ALLDONE
