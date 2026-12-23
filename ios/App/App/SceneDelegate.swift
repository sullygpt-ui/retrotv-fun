import UIKit
import Capacitor

// iOS 26 requires apps to adopt the UIScene lifecycle: one built against that SDK
// without a scene manifest is terminated at launch, before any of our code runs.
// Capacitor 7's template still ships the pre-scene AppDelegate, so this class
// supplies the missing half. UIKit builds the window from Main.storyboard (named
// by UISceneStoryboardFile in Info.plist) and assigns it here; what it no longer
// sends to the app delegate — opened URLs and user activities — is forwarded to
// Capacitor's proxy so the App plugin still sees deep and universal links.
//
// Remove this file if Capacitor's own template adopts scenes in a later release.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene,
               willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        if let url = connectionOptions.urlContexts.first?.url {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
        }
        for activity in connectionOptions.userActivities {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared,
                                                            continue: activity,
                                                            restorationHandler: { _ in })
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        guard let url = URLContexts.first?.url else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared,
                                                        continue: userActivity,
                                                        restorationHandler: { _ in })
    }
}
