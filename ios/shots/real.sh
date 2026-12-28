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
block() { sudo sed -i '' -e '/ api\./d' /etc/hosts; printf "$1 api.open-meteo.com\n$1 api.weather.gov\n" | sudo tee -a /etc/hosts; sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; }
case $PART in
now) block 127.0.0.1; t testRefresh 2-refused; down; saved show # as when nothing answers at once
  saved age 5; up 4; t testRefresh 4-restart-5h
  down; saved age 40; up 5; t testRefresh 5-restart-45h ;;
hang) block 10.255.255.1; xcrun simctl location $ID clear; t testRefresh 3-hanging; down; saved show; up 3; t testLook 3-hanging-restart ;; # a signal that leads nowhere, and no location
none) block 127.0.0.1; down; saved drop; up 6; t testLook 6-restart-none; t testRefresh 6-restart-none-r; t testAddOne 7-added-none ;;
esac
ls $DATA/Library/Logs/CrashReporter ~/Library/Logs/DiagnosticReports 2>/dev/null | tail -20
cp ~/Library/Logs/DiagnosticReports/WeatherDX* $OUT/ 2>/dev/null
for f in $OUT/log-*.txt; do grep -E "WXT|timeline.store.*(reload:|entries|Reload|error|fail)|Request (began|started|ended)|timed out|Timed out|jetsam|crash" $f | grep -i -E "weatherdx|WXT" | cut -c1-420 > $f.short; rm $f; done
for f in $OUT/*.png; do sips -s format jpeg -s formatOptions 70 --resampleWidth 600 $f --out ${f%.png}.jpg > /dev/null && rm $f; done
pkill -f 'log stream'; xcrun simctl shutdown $ID; pkill -f launchd_sim; date; true
