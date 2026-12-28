# Scratch only: the widget's saved forecast on the simulator. saved.py DEVICE_DATA show | age HOURS | drop
import glob, json, plistlib, sys
root, what = sys.argv[1], sys.argv[2]
for m in glob.glob(root + '/Containers/Data/PluginKitPlugin/*/.com.apple.mobile_container_manager.metadata.plist'):
    if plistlib.load(open(m, 'rb')).get('MCMMetadataIdentifier') != 'com.weatherdx.app.widget': continue
    f = m.rsplit('/', 1)[0] + '/Library/Preferences/com.weatherdx.app.widget.plist'
    try: p = plistlib.load(open(f, 'rb'))
    except FileNotFoundError: import subprocess; print('no file', subprocess.run(['find', root, '-name', 'com.weatherdx.app.widget*'], capture_output=True, text=True).stdout); continue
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
