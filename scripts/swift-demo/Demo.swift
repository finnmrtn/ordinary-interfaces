import SwiftUI

// Every SwiftUI component on one screen. DemoTests.swift uses it like a finger would.
@main
struct Demo: App {
    var body: some Scene {
        WindowGroup { Stage().ordinaryStyle(.app) }
    }
}

struct Stage: View {
    @State private var range = 0
    @State private var on = false
    @State private var chairs = 8
    private let questions: [OrdinaryAccordion.Item] = [
        .init(title: "Can I bring a bike?", text: "Yes, on every train outside rush hour. Put it in the last carriage."),
        .init(title: "What about a dog?", text: "Small ones ride free."),
    ]

    var body: some View {
        VStack(spacing: 36) {
            OrdinarySegmented(items: ["Day", "Week", "Month"], selection: $range, label: "Range")
            Toggle("Reminders", isOn: $on).toggleStyle(.ordinary)
            OrdinaryStepper(value: $chairs, range: 0...48, label: "chairs")
            OrdinaryAccordion(items: questions)
        }
        .padding(24)
        .frame(maxHeight: .infinity)
        .background(Color(red: 0.95, green: 0.95, blue: 0.96))
    }
}
