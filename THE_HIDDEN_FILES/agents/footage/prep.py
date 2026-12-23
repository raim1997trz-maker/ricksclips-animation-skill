"""Prepare source films: clean progressive work copies, shot boundaries, stains of the scan.
   python prep.py [alias ...]   -> footage/work/<alias>.mp4, footage/shots.json"""
import json, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
R = Path(__file__).resolve().parents[2]; SRC, W = R/"footage/source", R/"footage/work"
FILMS = json.loads((R/"footage/films.json").read_text())

def probe(f):
    o = subprocess.run(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=field_order","-of","csv=p=0",f],capture_output=True,text=True).stdout
    return "tff" if "tt" in o else "bff" if "bb" in o else ""

def work(a):
    out = W/f"{a}.mp4"
    if out.exists(): return
    f = SRC/FILMS[a]["file"]; o = probe(f)
    # film scans keep a clean 3:2 pattern and go back to 24 frames; newsreel transfers do not, so they stay at 29.97 and are only deinterlaced
    # send_frame matters: one frame in, one frame out, otherwise the time scale drifts
    vf = ("" if not o else "bwdif=mode=send_frame:deint=all," if FILMS[a].get("mono") else f"fieldmatch=order={o}:combmatch=full,bwdif=mode=send_frame:deint=interlaced,decimate,") + "hqdn3d=2:1.5:4:4,format=yuv420p"
    t = W/f"{a}.tmp.mp4"
    subprocess.run(["ffmpeg","-v","error","-y","-threads","2","-i",f,"-vf",vf,"-an","-c:v","libx264","-preset","veryfast","-crf","13","-g","12","-bf","0",t],check=True)
    t.rename(out)

def shots(a):
    """cut times from the jump in small grey frames compared with neighbours"""
    f = W/f"{a}.mp4"
    r = subprocess.run(["ffmpeg","-v","error","-i",f,"-vf","scale=32:24:flags=area","-pix_fmt","rgb24","-f","rawvideo","-"],capture_output=True).stdout
    x = np.frombuffer(r,np.uint8).reshape(-1,24,32,3).astype(np.float32)
    # frames per second of real time: the header rate of field-matched copies can be wrong, so count frames over the source's length
    d = float(json.loads(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","json",SRC/FILMS[a]["file"]],capture_output=True,text=True).stdout)["format"]["duration"])
    fps = len(x)/d; print(a, round(len(x)/d,3), "fps")
    df = np.abs(np.diff(x,axis=0)).mean((1,2,3)); cuts=[0]
    for i in range(len(df)):
        nb = np.r_[df[max(0,i-6):i],df[i+1:i+7]]
        if df[i] > 7 and df[i] > 3.2*(np.median(nb)+.6) and (i+1-cuts[-1]) > 5: cuts.append(i+1)
    cuts.append(len(x))
    res = {"fps":fps,"n":len(x),"shots":[[c/fps,e/fps] for c,e in zip(cuts,cuts[1:])]}
    if FILMS[a].get("flat"):      # colour bleeding along the left edge of the scan: mean column profile of the whole film
        p = x[::12].mean((0,1)); res["flat"] = (p/p[14:30].mean(0)).round(3).tolist()
    return a, res

if __name__ == "__main__":
    W.mkdir(exist_ok=True); A = sys.argv[1:] or list(FILMS)
    A.sort(key=lambda a:-(SRC/FILMS[a]["file"]).stat().st_size if (SRC/FILMS[a]["file"]).exists() else 0)
    with ThreadPoolExecutor(3) as p: list(p.map(work,A))
    P = R/"footage/shots.json"; S = json.loads(P.read_text()) if P.exists() else {}
    C = R/"footage/crops.json"; K = json.loads(C.read_text()) if C.exists() else {}
    A = [a for a in A if a not in S or a not in K or (W/f"{a}.mp4").stat().st_mtime > P.stat().st_mtime]       # only what is new
    if not A: sys.exit(print("footage: nothing new to prepare"))
    with ThreadPoolExecutor(3) as p: S.update(dict(p.map(shots,A)))
    P.write_text(json.dumps(S)); subprocess.run([sys.executable, str(R/"agents/footage/crops.py"), *A], check=True); print({a:len(S[a]["shots"]) for a in A})
