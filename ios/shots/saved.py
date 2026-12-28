# Scratch only: the widget's saved forecast on the simulator. saved.py DEVICE_DATA show | age HOURS | drop
import glob, json, plistlib, sys
root, what = sys.argv[1], sys.argv[2]
import os, shutil
f = root + '/Library/Preferences/com.weatherdx.app.widget.plist' # the simulator keeps the widget's defaults here
if what == 'timelines': # as after an update or a new signature: iOS has no finished pictures of the widget left
    for m in glob.glob(root + '/Containers/Data/PluginKitPlugin/*/SystemData/com.apple.chrono/timelines'): print(m, os.listdir(m)); shutil.rmtree(m)
    sys.exit()
p = plistlib.load(open(f, 'rb'))
if what == 'drop': p = {k: v for k, v in p.items() if k != 'wx'}
if what == 'age' and 'wx' in p:
    w = json.loads(p['wx']); d = float(sys.argv[3]) * 3.6e6
    w['at'] -= d
    for h in w['hours']: h['at'] -= d
    for y in w['days']:
        for k in ('at', 'rise', 'set'): y[k] -= d
    p['wx'] = json.dumps(w).encode()
if what != 'show': plistlib.dump(p, open(f, 'wb'), fmt=plistlib.FMT_BINARY)
print({k: (json.loads(v)['at'], len(json.loads(v)['hours'])) if k == 'wx' else v for k, v in p.items()})
