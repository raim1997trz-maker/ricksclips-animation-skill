cd /home/user/cat_build/world
for s in 1 2 3 4 5 6 7 8 9 10; do python3 cat3d.py --scenes $s --res 150 --samples 48 --out plates 2>&1 | grep -E "^scene|Traceback|Error:"; done
echo ALLDONE
