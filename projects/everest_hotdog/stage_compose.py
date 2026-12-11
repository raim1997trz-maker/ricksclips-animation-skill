"""Stage 2 runner: compose every shot, run character/text QC (R5, R6), auto-fix, write report + contact sheet."""
import os, sys, json, pickle, subprocess
import numpy as np
from PIL import Image, ImageDraw
import scene, gfx
from shots import SHOTS

def luminance(im, box):
    a = np.asarray(im.crop(box).convert('L')).astype(np.float32)
    return a.mean() if a.size else 0

def check_shot(shot):
    sid = shot['id']
    for k in list(scene.PLACE):
        if k == sid: del scene.PLACE[k]
    im, rep = scene.compose(shot, 0.95)
    bg = scene.load_bg(sid)[2]
    fails = []
    # R5 characters
    for c, r in zip(shot.get('chars', []), rep['chars']):
        if r['mode'] == 'ground':
            fx, fy = r['foot']; s = r['s']
            if not r['on_ground']: fails.append(f"R5 {r['who']} not on ground")
            if r.get('same_ground_line_as_prop') is False: fails.append(f"R5 {r['who']} feet not on the prop's ground line")
            # contact shadow measured: snow beside the feet must get darker
            if r.get('occluded_by'): continue
            hpx = 400 * s   # just under the sunk soles: no character pixels, only the shadow on the snow
            box = (int(fx - 0.12 * hpx), int(fy + 2), int(fx + 0.12 * hpx), int(fy + max(6, 0.015 * hpx)))
            drop = 1 - luminance(im, box) / max(1, luminance(bg, box))
            r['shadow_darkening'] = round(float(drop), 3)
            if drop < (0.04 if shot['light'] in ('night', 'storm') else 0.08): fails.append(f"R5 {r['who']} contact shadow too weak ({drop:.2f})")
            head_top = fy - 400 * s - (110 * s if r['who'] == 'hero' else 0)
            if head_top < 0: fails.append(f"R5 {r['who']} head cut off")
        if r['mode'] == 'closeup' and not r.get('feet_offscreen'):
            fails.append(f"R5 {r['who']} close-up but feet visible (would float)")
        if r['mode'] == 'inpot' and not r.get('found'):
            fails.append('R5 pot not found for sausages')
    for m in rep['char_metrics']:
        if m['face_covered'] > 0.25: fails.append(f"R5d {m['who']} face covered by an item ({m['face_covered']:.0%})")
        if m['head_on_screen'] < 0.6: fails.append(f"R5d {m['who']} head mostly off screen")
        if m.get('mode') == 'ground' and m.get('body_on_screen', 1) < 0.9: fails.append(f"R5e {m['who']} body cut by the frame edge ({m['body_on_screen']:.0%} inside)")
        if m['visible_fraction'] < 0.3: fails.append(f"R5e {m['who']} hidden ({m['visible_fraction']:.0%} visible)")
    # R7 relight pass: shading away from the light, rim light, cast/contact shadow present
    for m in rep['char_metrics']:
        rl = m.get('relight') or {}
        if not rl: continue
        if rl.get('shade_ratio', 1) > 0.9: fails.append(f"R7 {m['who']} no visible shading away from the light ({rl.get('shade_ratio')})")
        if rl.get('rim_px', 0) < 50: fails.append(f"R7 {m['who']} no rim light")
    if rep['outline_max_canvas_px'] > gfx.OUTLINE_MAX + 1e-6:
        fails.append('R5 outline too thick')
    # R6 in-scene text sits on a detected object
    for sg in rep['signs']:
        if not sg['found']: fails.append(f"R6 '{sg['target']}' not found for text")
        elif sg['area'] < 0.01: fails.append(f"R6 '{sg['target']}' too small for text")
        else:
            if sg['cap_height_px'] < 45: fails.append(f"R6c text too small ({sg['cap_height_px']}px)")
            if sg.get('covered_by_character', 0) > 0.1: fails.append(f"R6c text hidden behind a character")
    rep['fails'] = fails
    return im, rep

if __name__ == '__main__':
    bgrep = json.load(open('bg/report.json'))
    report, thumbs = {}, []
    for shot in SHOTS:
        im, rep = check_shot(shot)
        base = shot.get('reuse', shot['id'])
        while 'reuse' in scene.BYID[base]: base = scene.BYID[base]['reuse']
        b = bgrep.get(str(base), {})
        bgf = b.get('tries', [{}])[-1].get('fails', []) if b and not b.get('passed') else []
        rep['bg_fails'] = bgf
        rep['bg_tries'] = len(b.get('tries', []))
        report[shot['id']] = rep
        status = 'PASS' if not rep['fails'] and not bgf else 'FAIL ' + '; '.join(rep['fails'] + bgf)
        print(f"shot {shot['id']:2d}: {status}", flush=True)
        t = im.resize((216, 384))
        d = ImageDraw.Draw(t)
        d.rectangle((0, 0, 216, 26), fill=(0, 140, 60) if status == 'PASS' else (190, 30, 30))
        d.text((6, 4), f"#{shot['id']} {'OK' if status == 'PASS' else 'FIX'}", fill='white', font=gfx.font(18))
        thumbs.append(t)
        im.save(f'bg/composed_{shot["id"]:02d}.jpg', quality=88)
    pickle.dump(scene.SEG, open('bg/seg_cache.pkl', 'wb'))
    pickle.dump(scene.PLACE, open('bg/place_cache.pkl', 'wb'))
    json.dump(report, open('qc_report.json', 'w'), indent=1, default=str)
    sheet = Image.new('RGB', (216 * 8 + 9 * 6, 384 * 5 + 6 * 6), 'white')
    for i, t in enumerate(thumbs):
        sheet.paste(t, (6 + (i % 8) * 222, 6 + (i // 8) * 390))
    sheet.save('contact_sheet.jpg', quality=90)
