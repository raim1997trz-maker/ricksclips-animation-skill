#!/bin/bash
cd /home/user/cig_build/world
for s in 1 2 3 4 5 6 7 8 9 10 11; do python3 cig3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Error:|Traceback"; done
rm -rf plates_anim/03; python3 cig3d.py --scenes 3 --res 100 --samples 16 --out plates_anim --anim 2>&1 | grep -E "^anim|Error:|Traceback"
echo ALLDONE
