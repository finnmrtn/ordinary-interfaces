import SwiftUI

/// Slim to look at, easy to hit. A style for the normal Toggle, so everything a Toggle can do still works.
///
///     Toggle("Reminders", isOn: $on).toggleStyle(.ordinary)
struct OrdinarySwitchStyle: ToggleStyle {
    @Environment(\.ordinary) private var style
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        HStack {
            configuration.label
            Spacer(minLength: 12)
            Button {
                withAnimation(reduceMotion ? nil : style.bounce) { configuration.isOn.toggle() }
            } label: {
                EmptyView()
            }
            .buttonStyle(Track(isOn: configuration.isOn, style: style, still: reduceMotion))
        }
        .opacity(isEnabled ? 1 : 0.45)
        .sensoryFeedback(.selection, trigger: configuration.isOn)
        .accessibilityRepresentation {
            Toggle(isOn: configuration.$isOn) { configuration.label }
        }
    }

    /// While held, the knob stretches toward the side it is about to go to.
    private struct Track: ButtonStyle {
        let isOn: Bool
        let style: OrdinaryStyle
        let still: Bool

        func makeBody(configuration: Configuration) -> some View {
            Capsule()
                .fill(isOn ? style.accent : Color(hex: 0x8E8E96))
                .frame(width: 46, height: 28)
                .overlay(alignment: isOn ? .trailing : .leading) {
                    Capsule()
                        .fill(.white)
                        .shadow(color: .black.opacity(0.25), radius: 1.5, y: 1)
                        .frame(width: configuration.isPressed && !still ? 28 : 22, height: 22)
                        .padding(3)
                }
                .contentShape(Rectangle().inset(by: -9))
                .animation(still ? nil : style.spring, value: configuration.isPressed)
        }
    }
}

extension ToggleStyle where Self == OrdinarySwitchStyle {
    static var ordinary: OrdinarySwitchStyle { OrdinarySwitchStyle() }
}

#Preview {
    @Previewable @State var on = true
    Toggle("Reminders", isOn: $on)
        .toggleStyle(.ordinary)
        .padding()
}
