import SwiftUI

/// A segmented control you can tap or drag. iOS 17 and later.
struct OrdinarySegmented: View {
    let items: [String]
    @Binding var selection: Int
    var label = ""

    /// Where the thumb is while a finger holds it, counted in items.
    @State private var held: CGFloat?
    @State private var start: CGFloat?
    @Environment(\.ordinary) private var style
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var spring: Animation? {
        reduceMotion ? nil : style.spring
    }

    var body: some View {
        GeometryReader { box in
            let cell = (box.size.width - 8) / CGFloat(max(items.count, 1))
            let place = held ?? CGFloat(selection)

            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: max(4, style.radius - 4), style: .continuous)
                    .fill(style.surface)
                    .shadow(color: .black.opacity(0.14), radius: 2, y: 1)
                    .frame(width: cell)
                    .scaleEffect(held == nil ? 1 : 0.96)
                    .offset(x: place * cell)

                HStack(spacing: 0) {
                    ForEach(items.indices, id: \.self) { index in
                        Text(items[index])
                            .fontWeight(.medium)
                            .lineLimit(1)
                            .foregroundStyle(style.text.opacity(abs(place - CGFloat(index)) < 0.5 ? 1 : 0.72))
                            .frame(width: cell)
                            .frame(maxHeight: .infinity)
                            .contentShape(Rectangle())
                            .onTapGesture { choose(index) }
                            .accessibilityAddTraits(index == selection ? [.isButton, .isSelected] : .isButton)
                            .accessibilityAction { choose(index) }
                    }
                }
            }
            .padding(4)
            .contentShape(Rectangle())
            .gesture(drag(cell: cell))
        }
        .frame(height: style.tall(48))
        .background(style.muted, in: RoundedRectangle(cornerRadius: style.radius, style: .continuous))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
        .sensoryFeedback(.selection, trigger: selection)
    }

    private func choose(_ index: Int) {
        withAnimation(spring) { selection = index }
    }

    private func drag(cell: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 6)
            .onChanged { value in
                let from = start ?? CGFloat(selection)
                start = from
                let last = CGFloat(items.count - 1)
                let next = min(last, max(0, from + value.translation.width / max(cell, 1)))
                withAnimation(.interactiveSpring) { held = next }
            }
            .onEnded { _ in
                let next = Int((held ?? CGFloat(selection)).rounded())
                withAnimation(spring) {
                    selection = next
                    held = nil
                }
                start = nil
            }
    }
}

#Preview {
    @Previewable @State var selection = 0
    OrdinarySegmented(items: ["Day", "Week", "Month"], selection: $selection, label: "Range")
        .padding()
}
