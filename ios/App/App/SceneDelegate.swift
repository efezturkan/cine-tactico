import UIKit
import Capacitor
import StoreKit
import Security
import AuthenticationServices

@objc(CrosscutNativePlugin)
class CrosscutNativePlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "CrosscutNativePlugin"
    public let jsName = "CrosscutNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareImage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keychainSet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keychainGet", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keychainDelete", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signInWithApple", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAppIcon", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAppIcon", returnType: CAPPluginReturnPromise),
    ]

    private let keychainService = "com.crosscutgame.app.identity"
    private var pendingAppleCall: CAPPluginCall?
    private var universalLinkObserver: NSObjectProtocol?
    private var deliveredColdStartUrl: String?

    // Universal Link (oda daveti): hem soguk acilis (lastURL yedegiyle) hem sicak acilis bildirimi dinlenir.
    // retainUntilConsumed: JS dinleyicisi gec baglanirsa olay kaybolmaz.
    override public func load() {
        universalLinkObserver = NotificationCenter.default.addObserver(forName: .capacitorOpenUniversalLink, object: nil, queue: .main) { [weak self] note in
            guard let self, let payload = note.object as? [String: Any], let url = payload["url"] as? URL else { return }
            let abs = url.absoluteString
            if self.deliveredColdStartUrl == abs {
                self.deliveredColdStartUrl = nil
                return
            }
            self.deliveredColdStartUrl = nil
            self.notifyListeners("universalLink", data: ["url": abs], retainUntilConsumed: true)
        }
        if let launchUrl = ApplicationDelegateProxy.shared.lastURL {
            let abs = launchUrl.absoluteString
            deliveredColdStartUrl = abs
            notifyListeners("universalLink", data: ["url": abs], retainUntilConsumed: true)
        }
    }

    deinit {
        if let obs = universalLinkObserver {
            NotificationCenter.default.removeObserver(obs)
        }
    }

    // Magaza ikonu (alternatif uygulama ikonu). Yalnizca bu listedeki adlar kabul edilir; null/bos = varsayilan ikon.
    private static let allowedIcons: Set<String> = ["AppIcon-Light", "AppIcon-Noir", "AppIcon-Gold", "AppIcon-Tech"]

    @objc func getAppIcon(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["name": UIApplication.shared.alternateIconName ?? NSNull()])
        }
    }

    @objc func setAppIcon(_ call: CAPPluginCall) {
        let raw = call.getString("name")
        let name: String? = (raw == nil || raw!.isEmpty) ? nil : raw
        if let n = name, !CrosscutNativePlugin.allowedIcons.contains(n) {
            call.reject("unknown icon")
            return
        }
        DispatchQueue.main.async {
            let app = UIApplication.shared
            guard app.supportsAlternateIcons else {
                call.resolve(["changed": false])
                return
            }
            if app.alternateIconName == name {
                call.resolve(["changed": false])
                return
            }
            app.setAlternateIconName(name) { error in
                if let error = error {
                    call.reject(error.localizedDescription)
                } else {
                    call.resolve(["changed": true])
                }
            }
        }
    }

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

    @objc func keychainSet(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty,
              let value = call.getString("value"),
              let data = value.data(using: .utf8) else {
            call.reject("Invalid keychain payload")
            return
        }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
        var item = query
        item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        if status == errSecSuccess {
            call.resolve(["ok": true])
        } else {
            call.reject("Keychain save failed: \(status)")
        }
    }

    @objc func keychainGet(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else {
            call.resolve(["value": NSNull()])
            return
        }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var ref: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &ref)
        if status == errSecSuccess, let data = ref as? Data, let value = String(data: data, encoding: .utf8) {
            call.resolve(["value": value])
        } else {
            call.resolve(["value": NSNull()])
        }
    }

    @objc func keychainDelete(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else {
            call.resolve(["ok": true])
            return
        }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: key,
        ]
        SecItemDelete(query as CFDictionary)
        call.resolve(["ok": true])
    }

    @objc func signInWithApple(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let prev = self.pendingAppleCall {
                prev.reject("Superseded by new Apple sign-in request")
                self.pendingAppleCall = nil
            }
            self.pendingAppleCall = call
            let provider = ASAuthorizationAppleIDProvider()
            let request = provider.createRequest()
            request.requestedScopes = [.email]
            // Sunucu, kimlik jetonundaki nonce'u ham nonce'un SHA-256 özetiyle karşılaştırır (yeniden oynatma koruması).
            if let hashedNonce = call.getString("nonce"), !hashedNonce.isEmpty {
                request.nonce = hashedNonce
            }
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? UIWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = pendingAppleCall else { return }
        pendingAppleCall = nil
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = cred.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8),
              !identityToken.isEmpty else {
            call.reject("Missing Apple identity token")
            return
        }
        var payload: [String: Any] = [
            "identityToken": identityToken,
            "user": cred.user,
        ]
        if let codeData = cred.authorizationCode,
           let authCode = String(data: codeData, encoding: .utf8),
           !authCode.isEmpty {
            payload["authorizationCode"] = authCode
        }
        call.resolve(payload)
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = pendingAppleCall else { return }
        pendingAppleCall = nil
        call.reject(error.localizedDescription)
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
