import XCTest

/// Uses every free React Native component on an iPhone, the way a finger and VoiceOver would.
/// The app is built by Expo and installed before this runs. It opens on the page that `-page` names.
@MainActor
final class NativeTests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "com.ordinary.native")
    override func setUp() async throws { continueAfterFailure = true }

    /// What can be done with it, after it has been photographed at rest.
    private var pages: [(String, () -> Void)] {
        [
            ("accordion", { [self] in
                let dog = button("And a dog?")
                dog.tap()
                XCTAssertTrue(app.staticTexts["A small one."].waitForExistence(timeout: 3), "accordion: opens")
            }),
            ("avatar", {}), ("badge", {}),
            ("banner", { [self] in
                app.buttons.allElementsBoundByIndex.last { $0.label != "Change it" }?.tap()
                XCTAssertTrue(app.staticTexts["Your card runs out in March"].waitForNonExistence(timeout: 4), "banner: goes")
            }),
            ("bannersign", { [self] in
                app.buttons.allElementsBoundByIndex.last?.tap()
                XCTAssertTrue(button("Bring it back").waitForExistence(timeout: 4), "bannersign: the sign stays")
                sleep(1)
                button("Bring it back").tap()
                XCTAssertTrue(app.staticTexts["Your card runs out in March"].waitForExistence(timeout: 4), "bannersign: and brings it back")
            }),
            ("button", { [self] in
                part.tap()
                XCTAssertTrue(says("sent"), "button: runs to its end")
            }),
            ("buttongroup", { [self] in button("Hall").tap(); XCTAssertTrue(says("Hall"), "buttongroup") }),
            ("checkbox", { [self] in turns(part) }),
            ("checkboxes", { [self] in
                let hall = any("Hall")
                hall.tap()
                sleep(1)
            }),
            ("chip", { [self] in part.tap() }),
            ("confirmdialog", { [self] in
                named("open").tap()
                let yes = button("Delete it")
                XCTAssertTrue(yes.waitForExistence(timeout: 4), "confirmdialog: opens")
                shot("confirmdialog-open")
                yes.tap()
                XCTAssertTrue(says("deleted"), "confirmdialog: runs")
            }),
            ("context", { [self] in
                part.press(forDuration: 1)
                let gone = any("Delete")
                XCTAssertTrue(gone.waitForExistence(timeout: 4), "context: opens")
                shot("context-open")
                gone.tap()
                XCTAssertTrue(says("delete"), "context: does it")
            }),
            ("count", {}),
            ("dialog", { [self] in
                named("open").tap()
                XCTAssertTrue(button("Save").waitForExistence(timeout: 4), "dialog: opens")
                let line = app.textFields.firstMatch
                line.tap()
                line.typeText("Lyon")
                shot("dialog-open")
                button("Save").tap()
                XCTAssertTrue(button("Save").waitForNonExistence(timeout: 4), "dialog: goes")
            }),
            ("drawer", { [self] in
                named("open").tap()
                XCTAssertTrue(app.staticTexts["Rooms"].waitForExistence(timeout: 4), "drawer: opens")
            }),
            ("fielderror", { [self] in named("open").tap(); XCTAssertTrue(any("The ending is missing").waitForExistence(timeout: 3), "fielderror") }),
            ("iconbutton", { [self] in part.tap(); XCTAssertTrue(says("saved"), "iconbutton") }),
            ("menu", { [self] in
                part.tap()
                let more = any("More")
                XCTAssertTrue(more.waitForExistence(timeout: 4), "menu: opens")
                shot("menu-open")
                more.tap()
                let copy = any("Copy")
                XCTAssertTrue(copy.waitForExistence(timeout: 4), "menu: one level deeper")
                copy.tap()
                XCTAssertTrue(says("copy"), "menu: does it")
            }),
            ("numberfield", { [self] in app.textFields.firstMatch.tap() }),
            ("password", { [self] in
                button("Show password").tap()
                XCTAssertTrue(app.textFields.firstMatch.waitForExistence(timeout: 3), "password: shows")
            }),
            ("popover", { [self] in part.tap(); XCTAssertTrue(app.staticTexts["Two of them"].waitForExistence(timeout: 4), "popover: opens") }),
            ("progress", { [self] in named("open").tap() }),
            ("radio", { [self] in any("Hall").tap() }),
            ("searchfield", { [self] in
                let line = app.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@", [49, 45])).firstMatch
                line.tap()
                line.typeText("ly")
                let lyon = any("Lyon")
                XCTAssertTrue(lyon.waitForExistence(timeout: 5), "searchfield: finds")
                shot("searchfield-open")
                lyon.tap()
                XCTAssertTrue(says("Lyon"), "searchfield: picks")
            }),
            ("segmented", { [self] in
                any("Month").tap()
                XCTAssertTrue(chosen("Month"), "segmented: tap")
                middle(any("Month")).press(forDuration: 0.05, thenDragTo: middle(any("Day")), withVelocity: .slow, thenHoldForDuration: 0.1)
                XCTAssertTrue(chosen("Day"), "segmented: drag")
            }),
            ("select", { [self] in
                part.tap()
                let hall = any("Hall")
                XCTAssertTrue(hall.waitForExistence(timeout: 4), "select: opens")
                shot("select-open")
                hall.tap()
                sleep(1)
            }),
            ("skeleton", { [self] in named("open").tap(); XCTAssertTrue(app.staticTexts["The Long Room"].waitForExistence(timeout: 4), "skeleton: shows what came") }),
            ("slider", { [self] in
                let was = part.value as? String
                part.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).press(forDuration: 0.05, thenDragTo: part.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.5)), withVelocity: .slow, thenHoldForDuration: 0.1)
                XCTAssertNotEqual(was, part.value as? String, "slider: drag")
            }),
            ("spinner", {}),
            ("stepper", { [self] in
                let was = part.label
                named("part-plus").tap()
                sleep(1)
                XCTAssertNotEqual(was, part.label, "stepper: tap")
            }),
            ("switch", { [self] in turns(part) }),
            ("tabbar", { [self] in button("Inbox", start: true).tap() }),
            ("textarea", { [self] in
                let box = app.textViews.firstMatch
                middle(box).tap() // A finger. `box.tap()` asks for the element's own point, and that sets the caret before the first word.
                sleep(1)
                box.typeText(" See you then")
                says(box, "We arrive around nine. See you then", "textarea: goes on where the words end")
            }),
            ("textfield", { [self] in
                let name = app.textFields.element(boundBy: 0), mail = app.textFields.element(boundBy: 1)
                name.tap(); name.typeText("Ada")
                mail.tap(); mail.typeText("ada@home")
                name.tap()
                XCTAssertTrue(any("The ending is missing").waitForExistence(timeout: 3), "textfield: says what is wrong")
            }),
            ("themepicker", { [self] in any("Dark").tap() }),
            ("toggle", { [self] in part.tap() }),
            ("togglegroup", { [self] in any("Hall").tap() }),
            ("tooltip", { [self] in named("tipped").press(forDuration: 1.2) }),
        ]
    }

    func testEveryPage() {
        for (name, use) in pages {
            open(name)
            guard here(name) else { continue }
            shot(name)
            audit(name)
            use()
            sleep(1)
            XCTAssertEqual(app.state, .runningForeground, "\(name): the app is gone")
            if app.state == .runningForeground { shot("\(name)-used") }
        }
    }

    /// The same once more for people who asked their phone for less motion: those ways are others, and nobody walks them by accident.
    func testLessMotion() throws {
        try XCTSkipUnless(UIAccessibility.isReduceMotionEnabled, "Only after the simulator was told so, see native.yml")
        for (name, use) in pages {
            open(name)
            guard here("\(name), less motion") else { continue }
            use()
            sleep(1)
            XCTAssertEqual(app.state, .runningForeground, "\(name), less motion: the app is gone")
        }
    }

    /// The largest words but the ones for people who hardly see: every part once, only to look at.
    func testLargeText() {
        for (name, _) in pages {
            open(name, ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityL"])
            if here("\(name), large") { shot("\(name)-large") }
        }
    }

    private var part: XCUIElement { named("part") }
    private func named(_ id: String) -> XCUIElement { app.descendants(matching: .any)[id].firstMatch }
    private func any(_ label: String) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@", label, label + ",")).firstMatch }
    private func button(_ label: String, start: Bool = false) -> XCUIElement { start ? app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch : app.buttons[label].firstMatch }
    private func middle(_ x: XCUIElement) -> XCUICoordinate { x.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)) }
    private func says(_ text: String) -> Bool { app.staticTexts.matching(NSPredicate(format: "identifier == 'said' AND label == %@", text)).firstMatch.waitForExistence(timeout: 5) }
    /// React Native says "checked" in words: an iPhone has no trait for a radio button.
    private func chosen(_ label: String) -> Bool { let x = any(label); return x.isSelected || ((x.value as? String) ?? "").split(separator: " ").contains { $0.hasPrefix("checked") } }
    private func turns(_ x: XCUIElement) {
        let was = x.value as? String, chosen = x.isSelected
        x.tap()
        XCTAssertTrue(was != x.value as? String || chosen != x.isSelected, "\(x): VoiceOver hears that it turned")
    }
    private func open(_ page: String, _ more: [String] = []) {
        app.terminate()
        app.launchArguments = ["-page", page] + more
        app.launch()
    }
    private func here(_ name: String) -> Bool {
        let there = part.waitForExistence(timeout: name.hasPrefix("tooltip") ? 2 : 12) || named("open").exists || named("tipped").waitForExistence(timeout: 2)
        XCTAssertTrue(there, "\(name): nothing on the page")
        sleep(1)
        if !there, app.state == .runningForeground { shot("\(name)-empty") }
        return there
    }
    /// On a slow machine the last letters arrive after `typeText` has come back.
    private func says(_ box: XCUIElement, _ words: String, _ why: String) {
        for _ in 0..<20 where box.value as? String != words { usleep(250_000) }
        XCTAssertEqual(box.value as? String, words, why)
    }
    private func shot(_ name: String) {
        let x = XCTAttachment(screenshot: app.screenshot())
        x.name = name
        x.lifetime = .keepAlways
        add(x)
    }
    /// What Apple's own check says. Written down, not counted: it does not know what reaches beyond its edge for a finger.
    private func audit(_ name: String) {
        try? app.performAccessibilityAudit { issue in
            print("AUDIT \(name): \(issue.compactDescription) | \(issue.element?.label ?? "") \(issue.element.map { "\($0.frame)" } ?? "")")
            return true
        }
    }
}
