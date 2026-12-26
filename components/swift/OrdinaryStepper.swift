import SwiftUI

/// Digits roll, and at the limit the number leans against the wall. iOS 17 and later.
struct OrdinaryStepper: View {
    @Binding var value: Int
    var range: ClosedRange<Int> = 0...99
    /// What is counted, for VoiceOver.
    let label: String

    @State private var push: CGFloat = 0
    @State private var bumps = 0
    @Environment(\.ordinary) private var style
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        HStack(spacing: 0) {
            button(by: -1)
            Text(value, format: .number.grouping(.never))
                .font(.system(size: 32, weight: .medium))
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .foregroundStyle(style.text)
                .contentTransition(reduceMotion ? .identity : .numericText(value: Double(value)))
                .frame(minWidth: style.room(72), maxWidth: .infinity)
                .offset(x: push)
            button(by: 1)
        }
        .padding(4)
        .frame(minWidth: 196)
        .fixedSize(horizontal: true, vertical: false)
        .background(style.muted, in: RoundedRectangle(cornerRadius: style.radius, style: .continuous))
        .sensoryFeedback(.selection, trigger: value)
        .sensoryFeedback(.impact(weight: .light), trigger: bumps)
        // One thing for VoiceOver: swipe up or down to change it.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue("\(value)")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: move(1)
            case .decrement: move(-1)
            @unknown default: break
            }
        }
    }

    private func button(by step: Int) -> some View {
        let isOff = !range.contains(value + step)
        return Button { move(step) } label: {
            ZStack {
                OrdinaryLine(ends: style.ends).frame(width: 15, height: style.stroke + 0.25)
                if step > 0 {
                    OrdinaryLine(ends: style.ends).frame(width: style.stroke + 0.25, height: 15)
                }
            }
            .foregroundStyle(style.text)
            .frame(width: style.tall(48), height: style.tall(48))
            .background(style.surface, in: RoundedRectangle(cornerRadius: max(4, style.radius - 4), style: .continuous))
            .opacity(isOff ? 0.45 : 1)
        }
        .buttonStyle(Give())
        // Holding a button repeats, and stops at the limit.
        .buttonRepeatBehavior(isOff ? .disabled : .enabled)
    }

    private func move(_ step: Int) {
        guard range.contains(value + step) else {
            bumps += 1
            guard !reduceMotion else { return }
            withAnimation(.easeOut(duration: 0.07)) {
                push = CGFloat(step) * 5
            } completion: {
                withAnimation(style.bounce) { push = 0 }
            }
            return
        }
        withAnimation(reduceMotion ? nil : style.spring) { value += step }
    }

    private struct Give: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View {
            configuration.label
                .scaleEffect(configuration.isPressed ? 0.95 : 1)
                .animation(.easeOut(duration: 0.14), value: configuration.isPressed)
        }
    }
}

#Preview {
    @Previewable @State var chairs = 9
    OrdinaryStepper(value: $chairs, range: 0...48, label: "chairs")
}
