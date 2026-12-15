#!/bin/bash
cd /home/user/bubble_build/world
for s in 1 2 3 4 5 6 7 8 9 10 11; do python3 bubble3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Error:|Traceback"; done
echo ALLDONE
