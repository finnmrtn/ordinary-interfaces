import XCTest

/// Uses every component the way a finger would.
@MainActor
final class DemoTests: XCTestCase {
    func testAll() {
        continueAfterFailure = true
        let app = XCUIApplication()
        app.launch()
        sleep(1)

        // Segmented: tap one, then drag the thumb back.
        let week = app.buttons["Week"], day = app.buttons["Day"], month = app.buttons["Month"]
        week.tap()
        XCTAssertTrue(week.isSelected)
        month.tap()
        XCTAssertTrue(month.isSelected)
        middle(month).press(forDuration: 0.05, thenDragTo: middle(day), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertTrue(day.isSelected)

        // Switch: tap the track itself.
        let toggle = app.switches["Reminders"]
        let track = toggle.coordinate(withNormalizedOffset: CGVector(dx: 1, dy: 0.5)).withOffset(CGVector(dx: -23, dy: 0))
        let before = toggle.value as? String
        track.tap()
        XCTAssertNotEqual(before, toggle.value as? String)
        track.press(forDuration: 0.6)
        XCTAssertEqual(before, toggle.value as? String)
        track.tap()

        // Stepper: one tap, then hold.
        let stepper = app.descendants(matching: .any)["chairs"].firstMatch
        XCTAssertEqual(stepper.value as? String, "8")
        let more = stepper.coordinate(withNormalizedOffset: CGVector(dx: 1, dy: 0.5)).withOffset(CGVector(dx: -28, dy: 0))
        more.tap()
        more.tap()
        XCTAssertEqual(stepper.value as? String, "10")
        more.press(forDuration: 1.6)
        XCTAssertGreaterThan(Int(stepper.value as? String ?? "") ?? 0, 12)

        // Accordion: opening one closes the other.
        let bike = app.buttons["Can I bring a bike?"], dog = app.buttons["What about a dog?"]
        XCTAssertEqual(bike.value as? String, "Open")
        dog.tap()
        XCTAssertEqual(dog.value as? String, "Open")
        XCTAssertEqual(bike.value as? String, "Closed")
        bike.tap()
        sleep(1)
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func middle(_ element: XCUIElement) -> XCUICoordinate {
        element.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    }
}
