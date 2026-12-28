import SwiftUI
import WidgetKit
let NEW = false
func ctx(_ W: Double, _ H: Double, _ f: WidgetFamily, _ L: Look, _ R: Reading?, _ c: Choice, _ place: String, _ now: MS, off: Bool, had: Bool) -> Ctx {
    Ctx(W: W, H: H, fam: f, L: L, R: R, choice: c, place: place, loadError: off, now: now, isC: false, is12: true, zone: TimeZone(secondsFromGMT: { let d = (12 * 3600 + 1440 - Int(Date().timeIntervalSince1970) % 86400) / 900 * 900; return d < -43200 ? d + 86400 : d }())!)
}
func locks(_ w: WX?, _ now: MS, off: Bool) -> LockViews { LockViews(f: Lock(w, now: now, celsius: false), loadError: off) }
