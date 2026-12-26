import SwiftUI

/// Colours, corners and springs for every Ordinary component. iOS 17 and later.
struct OrdinaryStyle {
    var accent = Color(hex: 0x232322)
    var onAccent = Color.white
    var surface = Color.white
    var muted = Color(hex: 0xE9E9EC)
    var text = Color(hex: 0x232322)
    var quiet = Color(hex: 0x66666D)
    var radius: CGFloat = 18
    /// Room inside things and between them. 1 is regular, 0.75 is tight, 1.25 is airy.
    var space: CGFloat = 1
    var letters = Font.Design.default
    /// Line weight of every sign.
    var stroke: CGFloat = 1.75
    /// How those lines end: straight, or round.
    var ends = CGLineCap.round
    /// For things that follow or change in place. Calm.
    var spring = Animation.spring(response: 0.42, dampingFraction: 0.86)
    /// For things that land after you let go. Livelier.
    var bounce = Animation.spring(response: 0.52, dampingFraction: 0.58)

    /// Padding and gaps, at the pace of `space`.
    func room(_ points: CGFloat) -> CGFloat { (points * space).rounded() }
    /// Heights of things you press. Half the pace, and never too low for a finger.
    func tall(_ points: CGFloat) -> CGFloat { max(min(points, 44), (points * (1 + (space - 1) / 2)).rounded()) }
}

/// One straight line of a sign, with the ends the style asks for.
struct OrdinaryLine: Shape {
    var ends: CGLineCap
    func path(in rect: CGRect) -> Path {
        ends == .round ? Path(roundedRect: rect, cornerRadius: min(rect.width, rect.height) / 2) : Path(rect)
    }
}

private struct OrdinaryStyleKey: EnvironmentKey {
    static let defaultValue = OrdinaryStyle()
}

extension EnvironmentValues {
    var ordinary: OrdinaryStyle {
        get { self[OrdinaryStyleKey.self] }
        set { self[OrdinaryStyleKey.self] = newValue }
    }
}

extension View {
    /// Put this on your first view once. Every component inside follows.
    func ordinaryStyle(_ style: OrdinaryStyle) -> some View {
        environment(\.ordinary, style).fontDesign(style.letters)
    }
}

extension Color {
    init(hex: UInt32) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}
