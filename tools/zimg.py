"""Queue Z-Image-Turbo stills on a local ComfyUI. Usage: python zimg.py jobs.json outdir
ZIMG_GRAPH is the text-to-image graph, saved from ComfyUI in API format; the node numbers below are the ones in that graph."""
import json, os, sys, time, urllib.request as u, urllib.parse as p, pathlib
H = "http://127.0.0.1:8188"
g = json.load(open(os.environ["ZIMG_GRAPH"]))["data"]["prompt"]
jobs = json.load(open(sys.argv[1])); out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
get = lambda path: u.urlopen(H + path, timeout=30).read()
q = json.loads(get("/queue"))
if q["queue_running"] or q["queue_pending"]:
    sys.exit("ComfyUI is busy with another job; not queueing")
for j in jobs:
    for seed in j["seeds"]:
        g["57:27"]["inputs"]["text"] = j["prompt"]
        g["57:13"]["inputs"].update(width=j.get("w", 1536), height=j.get("h", 960))
        g["57:3"]["inputs"]["seed"] = seed
        g["9"]["inputs"]["filename_prefix"] = "showcase/" + j["name"]
        t = time.time()
        r = json.loads(u.urlopen(u.Request(H + "/prompt", json.dumps({"prompt": g}).encode(), {"Content-Type": "application/json"})).read())
        while True:
            h = json.loads(get("/history/" + r["prompt_id"]))
            if h: break
            time.sleep(.5)
        h = h[r["prompt_id"]]
        if not h["outputs"]: sys.exit(json.dumps(h["status"])[:800])
        im = h["outputs"]["9"]["images"][0]
        f = out / f'{j["name"]}_{seed}.png'
        f.write_bytes(get("/view?" + p.urlencode(im)))
        print(f, round(time.time() - t, 1), "s", flush=True)
