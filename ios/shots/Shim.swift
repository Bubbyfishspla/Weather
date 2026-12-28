import SwiftUI
import WidgetKit
let NEW = true
func ctx(_ W: Double, _ H: Double, _ f: WidgetFamily, _ L: Look, _ R: Reading?, _ c: Choice, _ place: String, _ now: MS, off: Bool, had: Bool) -> Ctx {
    Ctx(W: W, H: H, fam: f, L: L, R: R, choice: c, place: place, notice: Notice(off ? .offline : nil, had: had), now: now, isC: false, is12: true, zone: TimeZone(identifier: "America/Chicago")!)
}
func locks(_ w: WX?, _ now: MS, off: Bool) -> LockViews { LockViews(f: Lock(w, now: now, celsius: false), notice: Notice(off ? .offline : nil, had: w != nil)) }
