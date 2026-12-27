import XCTest

// Taps Safari from outside the page, as a finger would reach it: a plain button first, then each game's Play.
final class PlayTests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let games = [
    ("property-deal", "rooftops", "Play the computer"),
    ("lines-down", "linesdown", "Start"),
    ("beeswax", "beeswax", "Start"),
    ("on-the-hour", "onthehour", "Start"),
    ("wards", "wards", "Start"),
    ("early-round", "earlyround", "Start"),
    ("right-of-way", "rightofway", "Start"),
  ]

  override func setUp() { continueAfterFailure = true }

  func open(_ address: String) {
    XCUIDevice.shared.system.open(URL(string: address)!)
    _ = safari.wait(for: .runningForeground, timeout: 30)
    // A new simulator's Safari can put a welcome sheet over the page.
    let welcome = safari.buttons["Continue"]
    if welcome.waitForExistence(timeout: 2) { welcome.tap() }
  }

  func shot(_ name: String) {
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.name = name
    picture.lifetime = .keepAlways
    add(picture)
  }

  func testPlayByTap() throws {
    open("http://127.0.0.1:8765/control.html")
    let control = safari.webViews.buttons["Control button"]
    XCTAssertTrue(control.waitForExistence(timeout: 60), "the control page did not open")
    control.tap()
    let clicked = safari.webViews.staticTexts["Control clicked"].waitForExistence(timeout: 15)
    shot("control")
    print("TAP control button clicked: \(clicked)")
    try XCTSkipUnless(clicked, "a plain button got no click, so Play cannot be tested")

    for (name, host, label) in games {
      for visit in ["first visit", "return visit"] {
        if visit == "return visit" {
          sleep(10) // long enough for the saved copy to be made
          safari.terminate()
        }
        open("https://\(host).hatethespurs.com/")
        let play = safari.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        guard play.waitForExistence(timeout: 45) else {
          shot("\(name) \(visit) no button")
          print("TAP \(name), \(visit): NOT TESTED, no \(label) button found")
          XCTFail("\(name): no button")
          continue
        }
        let start = Date()
        play.tap()
        var gone: TimeInterval?
        while Date().timeIntervalSince(start) < 12 {
          if !(play.exists && play.isHittable) { gone = Date().timeIntervalSince(start); break }
          usleep(200_000)
        }
        let stuck = safari.webViews.buttons["Load again"].exists
        shot("\(name) \(visit)")
        if let after = gone, !stuck {
          // The page's own safety net reloads at 3.5 s, so a slower move may be its doing, not the tap's.
          print("TAP \(name), \(visit): moved on after \(String(format: "%.1f", after)) s\(after > 3.5 ? " (slow enough to be the safety net)" : "")")
        } else {
          print("TAP \(name), \(visit): STUCK\(stuck ? ", the page showed Load again" : "")")
          print(safari.webViews.firstMatch.debugDescription.prefix(3000))
          XCTFail("\(name), \(visit): Play did not move on")
        }
      }
    }
  }
}
