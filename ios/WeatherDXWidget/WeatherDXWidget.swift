import WidgetKit
import SwiftUI
import AppIntents

struct Entry: TimelineEntry {
    let date: Date
    let wx: WX?
    let place: String
    let choice: Choice
    let trouble: Trouble?
    var notice: Notice { Notice(trouble, had: wx != nil) }
}

/// The settings a person can change with a long press on a widget, turned into what it shows.
protocol LookSettings: WidgetConfigurationIntent {
    /// look is the one the widget is for; the Weather DX widget has none of its own.
    func choice(_ look: Int?) -> Choice
    var called: NameSetting { get }
}

struct Provider<Settings: LookSettings>: AppIntentTimelineProvider {
    var look: Int? = nil

    func entry(_ date: Date, _ s: Settings, _ wx: WX?, trouble: Trouble? = nil, preview: Bool = false) -> Entry {
        // what was picked in the app's Settings counts for every widget; the gallery shows each as what it is
        Entry(date: date, wx: wx, place: Store.spot == nil ? "" : naming(s, preview: preview).words(spot: Store.place, city: Store.city), choice: (preview ? nil : Choice(WidgetPick.read())) ?? s.choice(look), trouble: trouble)
    }

    /// What the place is called: as picked in the app's Settings, else on the widget.
    func naming(_ s: Settings, preview: Bool = false) -> Naming { (preview ? nil : WidgetPick.read()?.name.flatMap(Naming.init)) ?? Naming(rawValue: s.called.rawValue) ?? .spot }

    func placeholder(in context: Context) -> Entry { Entry(date: Date(), wx: Store.wx, place: Store.place, choice: look.map { Choice(look: $0) } ?? Choice(look: Store.look, button: true), trouble: nil) }

    func snapshot(for s: Settings, in context: Context) async -> Entry {
        if context.isPreview || Store.wx != nil { return entry(Date(), s, Store.wx, preview: context.isPreview) }
        let trouble = await Loader.update(now: Date().ms)
        return entry(Date(), s, Store.wx, trouble: trouble)
    }

    // Each hour the sun moves on, and the picture turns with the weather and from dawn to day to night.
    // The forecast itself is read again every 30 minutes, or when the refresh button is pressed.
    func timeline(for s: Settings, in context: Context) async -> Timeline<Entry> {
        let now = Date()
        let trouble = await Loader.update(now: now.ms)
        if trouble != .offline, naming(s) == .city { await Loader.nameCity() }
        let wx = Store.wx // the new one, or without a connection the one saved before
        var entries = [entry(now, s, wx, trouble: trouble)]
        let next = ceil((now.ms + 1000) / 3_600_000) * 3_600_000
        for i in 0..<6 { entries.append(entry(Date(ms: next + Double(i) * 3_600_000), s, wx, trouble: trouble)) }
        return Timeline(entries: entries, policy: .after(now.addingTimeInterval(30 * 60)))
    }
}

// The buttons on the medium and larger widgets. They run inside the widget, so they need nothing from the app.
struct NextLookIntent: AppIntent {
    static var title: LocalizedStringResource = "Change look"
    static var isDiscoverable: Bool = false
    func perform() async throws -> some IntentResult {
        Store.look = (Store.look + 1) % NAMES.count
        return .result()
    }
}

struct RefreshIntent: AppIntent {
    static var title: LocalizedStringResource = "Refresh"
    static var isDiscoverable: Bool = false
    func perform() async throws -> some IntentResult {
        Store.force = true
        return .result()
    }
}

/// What the place is called at the top of a widget (Naming in Model.swift).
enum NameSetting: String, AppEnum {
    case spot, city, here
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Place name"
    static var caseDisplayRepresentations: [NameSetting: DisplayRepresentation] = [.spot: "Name of the spot", .city: "Closest city", .here: "Current location"]
}
/// Follow the sun, or always the same time of day, as in the app's settings.
enum SunSetting: String, AppEnum {
    case auto, dawn, day, night
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Time of day"
    static var caseDisplayRepresentations: [SunSetting: DisplayRepresentation] = [.auto: "Follows the sun", .dawn: "Always sunrise", .day: "Always daytime", .night: "Always night"]
    var phase: Phase? { Phase(rawValue: rawValue) }
}
enum FieldSetting: String, AppEnum {
    case wheat, grass, corn, sunflower
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Field"
    static var caseDisplayRepresentations: [FieldSetting: DisplayRepresentation] = [.wheat: "Wheat", .grass: "Grassy plain", .corn: "Corn", .sunflower: "Sunflowers"]
}
enum SkySetting: String, AppEnum {
    case live, golden, twilight, aurora
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Sky colors"
    static var caseDisplayRepresentations: [SkySetting: DisplayRepresentation] = [.live: "Live sky", .golden: "Golden hour", .twilight: "Twilight", .aurora: "Aurora"]
}
enum FlightSetting: String, AppEnum {
    case sectional, ifr, tac, nightops
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Flight chart"
    static var caseDisplayRepresentations: [FlightSetting: DisplayRepresentation] = [.sectional: "Sectional", .ifr: "IFR enroute", .tac: "Terminal", .nightops: "Night ops"]
}
enum SeaSetting: String, AppEnum {
    case harbor, admiralty, deep, arctic
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Nautical chart"
    static var caseDisplayRepresentations: [SeaSetting: DisplayRepresentation] = [.harbor: "Harbor", .admiralty: "Admiralty", .deep: "Deep water", .arctic: "Arctic"]
}
enum TopoSetting: String, AppEnum {
    case quad, desert, alpine, forest
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Map colors"
    static var caseDisplayRepresentations: [TopoSetting: DisplayRepresentation] = [.quad: "Quad sheet", .desert: "Canyon", .alpine: "Alpine", .forest: "Forest"]
}
enum NightSetting: String, AppEnum {
    case red, amber, green, dim
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Night vision color"
    static var caseDisplayRepresentations: [NightSetting: DisplayRepresentation] = [.red: "Red", .amber: "Amber", .green: "Green", .dim: "Dim red"]
}
/// Flyway as the app draws it now, or the widget's first one.
enum FlywaySetting: String, AppEnum {
    case app, original
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Flyway"
    static var caseDisplayRepresentations: [FlywaySetting: DisplayRepresentation] = [.app: "Like the app", .original: "Original"]
}
enum FrogSetting: String, AppEnum {
    case drawn, photo
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Frog"
    static var caseDisplayRepresentations: [FrogSetting: DisplayRepresentation] = [.drawn: "Drawn", .photo: "Realistic"]
}
/// The theme of the Weather DX widget. button: whatever the look button on it was last set to.
enum ThemeSetting: String, AppEnum {
    case button, sky, chart, topo, sea, night, fly, frogd, plains, launch, chair, above, iso
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Theme"
    static var caseDisplayRepresentations: [ThemeSetting: DisplayRepresentation] = [
        .button: "Change with the button", .sky: "Sky", .chart: "Flight chart", .topo: "Topo map", .sea: "Nautical chart", .night: "Night vision", .fly: "Flyway", .frogd: "Frog valley",
        .plains: "Plains", .launch: "Launch day", .chair: "First chair", .above: "Above the clouds", .iso: "Isobars"]
}

/// The Weather DX widget: every theme, one at a time. A widget from before this choice existed keeps the look its button was set to.
struct ThemeIntent: LookSettings {
    static var title: LocalizedStringResource = "Theme"
    static var description = IntentDescription("Pick a theme, or change it with the button on the widget. What is picked in the app's Settings comes first.")
    @Parameter(title: "Theme", default: .button) var theme: ThemeSetting
    @Parameter(title: "Colors", default: .live) var sky: SkySetting
    @Parameter(title: "Version", default: .sectional) var chart: FlightSetting
    @Parameter(title: "Colors", default: .quad) var topo: TopoSetting
    @Parameter(title: "Version", default: .harbor) var sea: SeaSetting
    @Parameter(title: "Color", default: .red) var night: NightSetting
    @Parameter(title: "Version", default: .app) var fly: FlywaySetting
    @Parameter(title: "Frog", default: .drawn) var frog: FrogSetting
    @Parameter(title: "Field", default: .wheat) var field: FieldSetting
    @Parameter(title: "Time of day", default: .auto) var sun: SunSetting
    @Parameter(title: "Place name", default: .spot) var called: NameSetting

    static var parameterSummary: some ParameterSummary {
        // The Lock Screen's widgets have no theme.
        When(widgetFamily: .equalTo, .accessoryCircular) { Summary() } otherwise: {
            When(widgetFamily: .equalTo, .accessoryRectangular) { Summary() } otherwise: {
                When(widgetFamily: .equalTo, .accessoryInline) { Summary() } otherwise: {
                    Switch(\.$theme) {
                        Case(.button) { Summary { \.$theme; \.$called } }
                        Case(.sky) { Summary { \.$theme; \.$sky; \.$called } }
                        Case(.chart) { Summary { \.$theme; \.$chart; \.$called } }
                        Case(.topo) { Summary { \.$theme; \.$topo; \.$called } }
                        Case(.sea) { Summary { \.$theme; \.$sea; \.$called } }
                        Case(.night) { Summary { \.$theme; \.$night; \.$called } }
                        Case(.fly) { Summary { \.$theme; \.$fly; \.$sun; \.$called } }
                        Case(.frogd) { Summary { \.$theme; \.$frog; \.$sun; \.$called } }
                        Case(.plains) { Summary { \.$theme; \.$field; \.$sun; \.$called } }
                        DefaultCase { Summary { \.$theme; \.$sun; \.$called } }
                    }
                }
            }
        }
    }

    func choice(_ look: Int?) -> Choice {
        guard let i = KEYS.firstIndex(of: theme.rawValue) else { return Choice(look: Store.look, button: true) }
        let version: String?
        switch theme {
        case .sky: version = sky.rawValue
        case .chart: version = chart.rawValue
        case .topo: version = topo.rawValue
        case .sea: version = sea.rawValue
        case .night: version = night.rawValue
        case .fly: version = fly.rawValue
        case .frogd: version = frog.rawValue
        case .plains: version = field.rawValue
        default: version = nil
        }
        return Choice(look: i, version: version, sun: [.fly, .frogd, .plains, .launch, .chair, .above, .iso].contains(theme) ? sun.phase : nil)
    }
}
struct PlainsIntent: LookSettings {
    static var title: LocalizedStringResource = "Plains"
    static var description = IntentDescription("Pick what grows in the field. What is picked in the app's Settings comes first.")
    @Parameter(title: "Field", default: .wheat) var field: FieldSetting
    @Parameter(title: "Time of day", default: .auto) var sun: SunSetting
    @Parameter(title: "Place name", default: .spot) var called: NameSetting
    func choice(_ look: Int?) -> Choice { Choice(look: look ?? FLYWAY, version: field.rawValue, sun: sun.phase) }
}
struct SunIntent: LookSettings {
    static var title: LocalizedStringResource = "Time of day"
    static var description = IntentDescription("Follow the sun, or keep one time of day. What is picked in the app's Settings comes first.")
    @Parameter(title: "Time of day", default: .auto) var sun: SunSetting
    @Parameter(title: "Place name", default: .spot) var called: NameSetting
    func choice(_ look: Int?) -> Choice { Choice(look: look ?? FLYWAY, sun: sun.phase) }
}

let HOME: [WidgetFamily] = [.systemSmall, .systemMedium, .systemLarge, .systemExtraLarge]

struct WeatherDXWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX", intent: ThemeIntent.self, provider: Provider<ThemeIntent>()) { EntryView(entry: $0) }
            .configurationDisplayName("Weather DX")
            .description("How warm it is here, in any of the app's themes. What is picked in the app's Settings comes first.")
            .supportedFamilies(HOME + [.accessoryCircular, .accessoryRectangular, .accessoryInline])
            .contentMarginsDisabled()
    }
}

// The themes with a widget of their own in the gallery. Each shows the weather now over its own drawing. kind is how a phone remembers a widget that is in use: never change one.
struct PlainsWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX.plains", intent: PlainsIntent.self, provider: Provider<PlainsIntent>(look: 7)) { EntryView(entry: $0) }
            .configurationDisplayName("Plains").description("A red tractor in a field of wheat, grass, corn or sunflowers, under the weather you have now.")
            .supportedFamilies(HOME).contentMarginsDisabled()
    }
}
struct LaunchWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX.launch", intent: SunIntent.self, provider: Provider<SunIntent>(look: 8)) { EntryView(entry: $0) }
            .configurationDisplayName("Launch day").description("A rocket on its pad by the water, under the weather you have now.")
            .supportedFamilies(HOME).contentMarginsDisabled()
    }
}
struct ChairWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX.chair", intent: SunIntent.self, provider: Provider<SunIntent>(look: 9)) { EntryView(entry: $0) }
            .configurationDisplayName("First chair").description("Up the mountain on the chairlift, in the weather you have now.")
            .supportedFamilies(HOME).contentMarginsDisabled()
    }
}
struct AboveWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX.above", intent: SunIntent.self, provider: Provider<SunIntent>(look: 10)) { EntryView(entry: $0) }
            .configurationDisplayName("Above the clouds").description("The weather you have now, seen from the air.")
            .supportedFamilies(HOME).contentMarginsDisabled()
    }
}
struct IsoWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "WeatherDX.iso", intent: SunIntent.self, provider: Provider<SunIntent>(look: 11)) { EntryView(entry: $0) }
            .configurationDisplayName("Isobars").description("A drawn weather map with highs, lows and fronts. Not the real pressure map.")
            .supportedFamilies(HOME).contentMarginsDisabled()
    }
}

@main
struct WeatherDXWidgets: WidgetBundle {
    var body: some Widget {
        WeatherDXWidget()
        PlainsWidget()
        LaunchWidget()
        ChairWidget()
        AboveWidget()
        IsoWidget()
    }
}
