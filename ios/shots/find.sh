set -x; date; OUT=$PWD/out; mkdir -p $OUT; touch $OUT/said.txt; chmod 666 $OUT/said.txt
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
c=[(k,x['name'],x['udid']) for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'] in ('iPhone 16','iPhone 17','iPhone 15')]
print(c[-1],file=sys.stderr); print(c[-1][2])")
RUN=$(ls build/Build/Products/*.xctestrun | head -1); APP=build/Build/Products/Release-iphonesimulator/WeatherDX.app; B=com.weatherdx.app
xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b > /dev/null; sleep 15
xcrun simctl status_bar $ID override --time 9:41 --batteryLevel 100 --cellularBars 4 || true
t() { TEST_RUNNER_SHOT_DIR=$OUT TEST_RUNNER_SHOT_NAME=$2 perl -e 'alarm 420; exec @ARGV' xcodebuild test-without-building -xctestrun $RUN -destination "id=$ID" -only-testing:WidgetUI/Find/$1 > $OUT/t-$2.txt 2>&1 < /dev/null; date; grep -E "error|passed|failed" $OUT/t-$2.txt | cut -c1-300 | tail -5; }
fresh() { xcrun simctl uninstall $ID $B; xcrun simctl install $ID $APP; xcrun simctl privacy $ID reset location $B; }
fresh; xcrun simctl location $ID set 39.7392,-104.9903
t testFirst 1-first
xcrun simctl location $ID set 38.2544,-104.6091; t testAgain 2-moved
xcrun simctl location $ID clear; sleep 3; t testLost 3-lost
if [ "$1" = new ]; then fresh; xcrun simctl location $ID set 39.7392,-104.9903; t testRough 4-rough; fi
cat $OUT/said.txt
for f in $OUT/*.png; do sips -s format jpeg -s formatOptions 80 --resampleWidth 600 $f --out ${f%.png}.jpg > /dev/null && rm $f; done
xcrun simctl shutdown $ID; true
