# Scratch only: the real widgets on a simulator's Home Screen, online, offline, after a restart and with an old or no forecast.
set -x; date
OUT=$PWD/out; mkdir -p $OUT
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
c=[(k,x['name'],x['udid']) for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'] in ('iPhone 16','iPhone 17','iPhone 15')]
print(c[-1],file=sys.stderr); print(c[-1][2])")
DATA=$HOME/Library/Developer/CoreSimulator/Devices/$ID/data
APP=build/Build/Products/Release-iphonesimulator/WeatherDX.app
RUN=$(ls build/Build/Products/*.xctestrun | head -1)
up() { xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b > /dev/null; sleep 20
  (xcrun simctl spawn $ID log stream --level info --style compact --predicate 'process == "chronod" OR process CONTAINS "WeatherDX" OR (process == "SpringBoard" AND eventMessage CONTAINS "weatherdx") OR (process == "ReportCrash")' >> $OUT/log-$1.txt 2>&1 &) ; }
down() { xcrun simctl shutdown $ID; sleep 5; }
t() { TEST_RUNNER_SHOT_DIR=$OUT TEST_RUNNER_SHOT_NAME=$2 perl -e 'alarm 600; exec @ARGV' xcodebuild test-without-building -xctestrun $RUN -destination "id=$ID" -only-testing:WidgetUI/Place/$1 > $OUT/t.txt 2>&1 < /dev/null; date; grep -E "error|passed|failed|Failed" $OUT/t.txt | cut -c1-400 | tail -8; cp $OUT/t.txt $OUT/t-$2.txt; }
saved() { python3 shots/saved.py $DATA "$@"; }
up 1
xcrun simctl install $ID $APP
xcrun simctl location $ID set 34.0522,-118.2437
for a in com.weatherdx.app com.weatherdx.app.widget; do xcrun simctl privacy $ID grant location $a; done
t testAdd 1-online-$PART; saved show
# cut off for good: the two services by name and by every address they have. drop: nothing comes back, as with a signal that leads nowhere; return: refused at once
block() { for h in api.open-meteo.com api.weather.gov; do for t in A AAAA; do for n in 1 2 3; do dig +short $t $h @8.8.8.8 | grep -E '^[0-9a-f.:]+$'; done; done; done | sort -u > ips
  (echo 'set skip on lo0'; while read i; do echo "block $1 out quick to $i"; done < ips) > pf.conf; wc -l pf.conf; sudo pfctl -f pf.conf; sudo pfctl -e; sudo pfctl -F states
  curl -s -m 5 -o /dev/null -w 'open-meteo %{http_code}\n' 'https://api.open-meteo.com/v1/forecast?latitude=34&longitude=-118'; }
block drop; xcrun simctl location $ID clear
down; saved show; saved timelines; up 2; t testLook 2-updated-hanging
down; saved age 5; up 3; t testLook 3-restart-5h; t testRefresh 3-restart-5h-r
down; saved age 45; saved timelines; up 4; t testLook 4-updated-45h
block return
down; saved drop; up 5; t testRefresh 5-none
down; saved timelines; up 6; t testLook 6-updated-none; t testAddOne 7-added-none
sudo pfctl -d
ls $DATA/Library/Logs/CrashReporter ~/Library/Logs/DiagnosticReports 2>/dev/null | tail -20
cp ~/Library/Logs/DiagnosticReports/WeatherDX* $OUT/ 2>/dev/null
for f in $OUT/log-*.txt; do grep -E "WXT|timeline.store.*(reload:|entries|Reload|error|fail)|Request (began|started|ended)|timed out|Timed out|jetsam|crash" $f | grep -i -E "weatherdx|WXT" | cut -c1-420 > $f.short; rm $f; done
for f in $OUT/*.png; do sips -s format jpeg -s formatOptions 70 --resampleWidth 600 $f --out ${f%.png}.jpg > /dev/null && rm $f; done
pkill -f 'log stream'; xcrun simctl shutdown $ID; pkill -f launchd_sim; date; true
