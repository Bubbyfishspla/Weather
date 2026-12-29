// Scratch only, never merged: the app on a simulated iPhone, from iOS's own questions to the place it shows.
import XCTest

@MainActor final class Find: XCTestCase {
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard"), app = XCUIApplication(bundleIdentifier: "com.weatherdx.app")
    var dir: String { ProcessInfo.processInfo.environment["SHOT_DIR"] ?? "/tmp" }
    var tag: String { ProcessInfo.processInfo.environment["SHOT_NAME"] ?? "shot" }
    func hold(_ s: Double) { RunLoop.current.run(until: Date().addingTimeInterval(s)) }
    func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir + "/" + tag + "-" + n + ".png")) }
    func tree(_ n: String, _ a: XCUIApplication) { try? a.debugDescription.write(toFile: dir + "/" + tag + "-" + n + ".txt", atomically: true, encoding: .utf8) }
    var place: String { app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Change location'")).firstMatch.exists ? app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Change location'")).firstMatch.label : "(not there yet)" }
    func say(_ s: String) { let l = "\(tag): \(s)\n"; print("WXF " + l); if let h = FileHandle(forWritingAtPath: dir + "/said.txt") { h.seekToEndOfFile(); h.write(Data(l.utf8)); h.closeFile() } }
    func watch(_ n: Int, _ name: String) { var was = ""; let t = Date(); for i in 0..<n { let p = place; if p != was { was = p; say(String(format: "%.0f s ", Date().timeIntervalSince(t)) + p); shot(name + "\(i)") }; hold(0.5) } }

    /// The very first start: iOS asks, the person says yes, and the app finds them by itself. exact: with Precise Location left on.
    func first(exact: Bool) {
        app.launch()
        let yes = sb.buttons["Allow While Using App"]
        guard yes.waitForExistence(timeout: 60) else { tree("noask", sb); shot("noask"); return XCTFail("no question") }
        shot("question")
        if !exact { let p = sb.buttons.matching(NSPredicate(format: "label CONTAINS 'Precise'")).firstMatch; if p.exists { p.tap(); hold(1); shot("precise-off") } else { tree("noprecise", sb) } }
        yes.tap(); watch(60, "start"); shot("found"); say("end " + place)
    }
    func testFirst() { first(exact: true) }
    func testRough() {
        first(exact: false)
        _ = app.buttons["Use my location"].firstMatch.waitForExistence(timeout: 60); app.buttons["Use my location"].firstMatch.tap(); hold(4); shot("asks-precise"); tree("asks-precise", sb)
        for l in ["Allow Once", "Allow While Using App", "Turn On", "Change to Precise Location"] where sb.buttons[l].exists { say("tap " + l); sb.buttons[l].tap(); break }
        watch(50, "after"); shot("exact"); say("end " + place)
    }
    /// The app is open and knows the place; now the phone can't tell where it is and the person asks.
    func testLost() {
        app.launch(); hold(20); say("start " + place)
        app.buttons["Use my location"].firstMatch.tap(); watch(70, "lost"); shot("lost"); say("end " + place); tree("lost", app)
    }
    func testAgain() { app.launch(); watch(60, "again"); shot("again"); say("end " + place) }
}
