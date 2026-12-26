cd /home/user/pasteur_build/world
for s in 1 2 3 4 5 6 7 8 9; do python3 rs3d.py --scenes $s --res 100 --samples 40 --real --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done
echo ALLDONE
