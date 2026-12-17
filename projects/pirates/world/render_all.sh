cd /home/user/pirate_build/world
(for s in 1 3 5 7 9; do python3 pr3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done; echo HALF_A) &
(for s in 2 4 6 8 10; do python3 pr3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done; echo HALF_B) &
wait
echo ALLDONE
