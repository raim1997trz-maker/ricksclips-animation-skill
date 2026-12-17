cd /home/user/traffic_build/world
(for s in 1 3 5 7; do python3 tl3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done; echo HALF_A) &
(for s in 2 4 6 8; do python3 tl3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done; echo HALF_B) &
wait
echo ALLDONE
