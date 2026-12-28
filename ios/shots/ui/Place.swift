// Scratch only, never merged: puts the real widgets on the simulator's Home Screen and takes pictures of them.
import XCTest

@MainActor final class Place: XCTestCase {
    let sb = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    var dir: String { ProcessInfo.processInfo.environment["SHOT_DIR"] ?? "/tmp" }
    var tag: String { ProcessInfo.processInfo.environment["SHOT_NAME"] ?? "shot" }
    func hold(_ s: Double) { RunLoop.current.run(until: Date().addingTimeInterval(s)) }
    func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: dir + "/" + n + ".png")) }
    func tree(_ n: String) { try? sb.debugDescription.write(toFile: dir + "/" + n + ".txt", atomically: true, encoding: .utf8) }
    func allow() {
        for l in ["Allow While Using App", "Allow", "Allow Once", "OK"] where sb.buttons[l].exists { sb.buttons[l].tap(); hold(1) }
    }

    /// widget: its name in the gallery, size: 0 small, 1 medium, 2 large
    func add(_ widget: String, _ size: Int) {
        XCUIDevice.shared.press(.home); hold(1.5)
        sb.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.80)).press(forDuration: 2)
        hold(1)
        if sb.buttons["Edit"].waitForExistence(timeout: 15) { sb.buttons["Edit"].tap(); hold(3) }
        guard sb.buttons["Add Widget"].waitForExistence(timeout: 15) else { tree("no-add"); shot("no-add"); return XCTFail("no Add Widget") }
        sb.buttons["Add Widget"].tap(); hold(2)
        shot("step-gallery-\(tag)"); let s = sb.searchFields.firstMatch
        guard s.waitForExistence(timeout: 8) else { tree("no-search"); shot("no-search"); return XCTFail("no search") }
        s.tap(); s.typeText("Weather DX"); hold(2)
        let cell = sb.cells.containing(NSPredicate(format: "label CONTAINS 'Weather DX'")).firstMatch
        let any = cell.exists ? cell : sb.descendants(matching: .any).matching(NSPredicate(format: "label == 'Weather DX' AND elementType != 49")).firstMatch
        guard any.waitForExistence(timeout: 8) else { tree("no-cell"); shot("no-cell"); return XCTFail("no app in the gallery") }
        shot("step-search-\(tag)"); any.tap(); hold(3); shot("step-cell-\(tag)-\(widget.prefix(4))"); tree("step-cell-\(tag)-\(widget.prefix(4))")
        let title = sb.staticTexts[widget]
        for _ in 0..<20 where !(title.exists && title.isHittable) { sb.swipeLeft(); hold(0.8) }
        for _ in 0..<size { sb.swipeLeft(); hold(0.8) }
        shot("gallery-\(tag)-\(widget.replacingOccurrences(of: " ", with: ""))-\(size)")
        let b = sb.buttons.matching(NSPredicate(format: "label CONTAINS 'Add Widget'")).firstMatch
        guard b.waitForExistence(timeout: 5) else { tree("no-button"); return XCTFail("no Add button") }
        b.tap(); hold(2)
        if sb.buttons["Done"].waitForExistence(timeout: 4) { sb.buttons["Done"].tap() }
        hold(3); allow()
    }

    func testAdd() {
        XCUIApplication().launch(); hold(6); allow(); shot("app-\(tag)")
        add("Weather DX", 1)
        hold(25); allow(); shot(tag); tree(tag)
    }
    func testAddOne() { add("Weather DX", 1); hold(50); shot(tag); tree(tag) }
    /// Presses the widget's own refresh button and looks again and again.
    func testRefresh() {
        XCUIDevice.shared.press(.home); hold(3); shot(tag + "-0")
        let r = sb.buttons.matching(NSPredicate(format: "label CONTAINS 'Refresh'")).firstMatch
        if r.waitForExistence(timeout: 5) { r.tap() } else { tree(tag + "-norefresh") }
        for i in [10, 40, 70] { hold(i == 10 ? 10 : 30); shot(tag + "-\(i)") }
        tree(tag)
    }
    func testLook() { XCUIDevice.shared.press(.home); hold(20); shot(tag); tree(tag) }
}
