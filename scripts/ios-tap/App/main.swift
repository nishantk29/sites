import UIKit

// A UI test needs an app of its own to belong to; the test drives Safari, not this.
final class Delegate: UIResponder, UIApplicationDelegate {}
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(Delegate.self))
