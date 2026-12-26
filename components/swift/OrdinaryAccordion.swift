import SwiftUI

/// Questions and answers. The text stays put, only the edge below it moves. iOS 17 and later.
struct OrdinaryAccordion: View {
    struct Item {
        let title: String
        let text: String
    }

    let items: [Item]
    @State private var open: Int?
    @Environment(\.ordinary) private var style
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(items: [Item], initial: Int? = 0) {
        self.items = items
        _open = State(initialValue: initial)
    }

    var body: some View {
        VStack(spacing: 6) {
            ForEach(items.indices, id: \.self) { index in
                row(items[index], isOpen: open == index) {
                    // Opening one closes the other in the same movement.
                    withAnimation(reduceMotion ? nil : style.spring) {
                        open = open == index ? nil : index
                    }
                }
            }
        }
        .sensoryFeedback(.selection, trigger: open)
    }

    private func row(_ item: Item, isOpen: Bool, action: @escaping () -> Void) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Button(action: action) {
                HStack(spacing: style.room(12)) {
                    Text(item.title)
                        .fontWeight(.medium)
                        .foregroundStyle(style.text)
                        .multilineTextAlignment(.leading)
                    Spacer(minLength: 0)
                    ZStack {
                        OrdinaryLine(ends: style.ends).frame(width: 14, height: style.stroke)
                        OrdinaryLine(ends: style.ends).frame(width: 14, height: style.stroke)
                            .rotationEffect(.degrees(isOpen ? 0 : 90))
                    }
                    .foregroundStyle(style.text)
                    .frame(width: 14, height: 14)
                }
                .padding(.horizontal, style.room(18))
                .padding(.vertical, style.room(14))
                .frame(minHeight: style.tall(52))
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityValue(isOpen ? "Open" : "Closed")

            Text(item.text)
                .font(.subheadline)
                .foregroundStyle(style.quiet)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, style.room(18))
                .padding(.bottom, style.room(18))
                .frame(height: isOpen ? nil : 0, alignment: .top)
                .opacity(isOpen ? 1 : 0)
                .clipped()
                .accessibilityHidden(!isOpen)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(style.surface)
        .clipShape(RoundedRectangle(cornerRadius: style.radius, style: .continuous))
    }
}

#Preview {
    OrdinaryAccordion(items: [
        .init(title: "Can I bring a bike?", text: "Yes, on every train outside rush hour."),
        .init(title: "What about a dog?", text: "Small ones ride free."),
    ])
    .padding()
    .background(Color(hex: 0xE9E9EC))
}
