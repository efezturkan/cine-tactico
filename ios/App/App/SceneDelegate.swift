import UIKit
import Capacitor
import StoreKit

@objc(CrosscutNativePlugin)
class CrosscutNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CrosscutNativePlugin"
    public let jsName = "CrosscutNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareImage", returnType: CAPPluginReturnPromise),
    ]

    @objc func requestReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let activeScene = UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .first { $0.activationState == .foregroundActive }
                ?? UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first

            guard let scene = activeScene else {
                call.resolve(["presented": false])
                return
            }

            if #available(iOS 16.0, *) {
                AppStore.requestReview(in: scene)
            } else {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve(["presented": true])
        }
    }

    @objc func shareImage(_ call: CAPPluginCall) {
        guard let base64 = call.getString("base64"),
              let imageData = Data(base64Encoded: base64) else {
            call.reject("Invalid base64 image payload")
            return
        }

        let rawName = call.getString("filename") ?? "crosscut-daily-ticket.png"
        let safeName = (rawName as NSString).lastPathComponent
        let tempURL = FileManager.default.temporaryDirectory
            .appendingPathComponent("\(UUID().uuidString)-\(safeName)")

        do {
            try imageData.write(to: tempURL, options: .atomic)
        } catch {
            call.reject("Could not write temporary PNG file")
            return
        }

        let text = call.getString("text") ?? ""
        DispatchQueue.main.async {
            guard let presenter = self.bridge?.viewController else {
                try? FileManager.default.removeItem(at: tempURL)
                call.reject("No active view controller")
                return
            }

            var items: [Any] = [tempURL]
            if !text.isEmpty {
                items.append(text)
            }

            let activity = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let popover = activity.popoverPresentationController {
                popover.sourceView = presenter.view
                popover.sourceRect = CGRect(
                    x: presenter.view.bounds.midX,
                    y: presenter.view.bounds.midY,
                    width: 1,
                    height: 1
                )
            }
            activity.completionWithItemsHandler = { _, completed, _, _ in
                try? FileManager.default.removeItem(at: tempURL)
                call.resolve(["shared": completed])
            }
            presenter.present(activity, animated: true)
        }
    }
}

class CrosscutViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(CrosscutNativePlugin())
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CrosscutViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
