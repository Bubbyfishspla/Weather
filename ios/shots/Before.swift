// Scratch only, never merged: the Lock Screen views as released before this change.
import SwiftUI
import WidgetKit
struct OldLockViews {
    let f: Lock?
    let loadError: Bool

    var icon: String { f.map { skyIcon($0.code, $0.day) + ".fill" } ?? "cloud.sun.fill" }

    // Where the temperature sits between today's low and high.
    @ViewBuilder var circular: some View {
        if let f {
            Gauge(value: f.spot) {
                EmptyView()
            } currentValueLabel: {
                Text("\(f.temp)").lineLimit(1).minimumScaleFactor(0.5)
            } minimumValueLabel: {
                Text("\(f.lo)").lineLimit(1).minimumScaleFactor(0.5)
            } maximumValueLabel: {
                Text("\(f.hi)").lineLimit(1).minimumScaleFactor(0.5)
            }
            .gaugeStyle(.accessoryCircular)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(f.spoken)
        } else {
            VStack(spacing: 0) {
                Image(systemName: icon).font(.system(size: 15))
                Text("–").font(.system(size: 20, weight: .semibold))
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(waiting)
        }
    }

    @ViewBuilder var rectangular: some View {
        if let f {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 5) {
                    Image(systemName: icon).font(.system(size: 17))
                    Text("\(f.temp)°").font(.system(size: 20, weight: .medium)).lineLimit(1).layoutPriority(1)
                    if let old = f.old {
                        Text("\(Text(Date(ms: old), style: .relative)) ago").font(.system(size: 12)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
                    }
                }
                Text(f.sky).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
                (Text(f.range).foregroundStyle(.secondary) + Text(f.chance.map { "  " + $0 } ?? "")).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(f.spoken)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                Text("Weather DX").font(.system(size: 16, weight: .semibold))
                Text(waiting).font(.system(size: 16)).foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    // One line above the clock. The phone shows as much of it as fits.
    @ViewBuilder var inline: some View {
        if let f {
            let now = "\(f.temp)°", chance = f.chance.map { " " + $0 } ?? ""
            ViewThatFits {
                Label(now + " " + f.range + chance, systemImage: icon)
                Label(now + chance, systemImage: icon)
                Label(now, systemImage: icon)
            }
            .accessibilityLabel(f.spoken)
        } else {
            Text("Weather DX")
        }
    }

    var waiting: String { loadError ? "No forecast yet" : "Finding you" }
}
