import UIKit
import SwiftUI
import UniformTypeIdentifiers

// Session keys match mobile/src/config.ts. The main app writes them into the
// App Group so this extension can send without opening ShareBetter.
enum ShareSession {
  static let tokenKey = "sb_token"
  static let apiBaseKey = "sb_api_base"

  static var appGroup: String {
    let bundle = Bundle.main.bundleIdentifier ?? "app.sharebetter.ios.share"
    let host = bundle.hasSuffix(".share") ? String(bundle.dropLast(".share".count)) : bundle
    return "group.\(host)"
  }

  static func load() -> (token: String, apiBase: String)? {
    guard let defaults = UserDefaults(suiteName: appGroup) else { return nil }
    guard
      let token = defaults.string(forKey: tokenKey), !token.isEmpty,
      let apiBase = defaults.string(forKey: apiBaseKey), apiBase.hasPrefix("https://")
    else { return nil }
    return (token, apiBase)
  }
}

enum ShareLoader {
  static func link(from context: NSExtensionContext?) async -> String? {
    let providers = (context?.inputItems as? [NSExtensionItem])?
      .flatMap { $0.attachments ?? [] } ?? []
    if let raw = await firstValue(in: providers, types: [UTType.url.identifier]),
       let http = httpURL(from: raw) {
      return http
    }
    if let text = await firstValue(
      in: providers,
      types: [UTType.plainText.identifier, UTType.text.identifier]
    ) {
      return firstHTTPURL(in: text)
    }
    return nil
  }

  private static func firstValue(in providers: [NSItemProvider], types: [String]) async -> String? {
    for provider in providers {
      for type in types where provider.hasItemConformingToTypeIdentifier(type) {
        if let item = await load(provider, type: type),
           let text = stringValue(item), !text.isEmpty {
          return text
        }
      }
    }
    return nil
  }

  private static func load(_ provider: NSItemProvider, type: String) async -> NSSecureCoding? {
    await withCheckedContinuation { continuation in
      let once = ResumeOnce()
      provider.loadItem(forTypeIdentifier: type, options: nil) { item, _ in
        once.run { continuation.resume(returning: item) }
      }
    }
  }

  private static func stringValue(_ item: NSSecureCoding) -> String? {
    if let url = item as? URL { return url.absoluteString }
    if let text = item as? String { return text }
    if let data = item as? Data { return String(data: data, encoding: .utf8) }
    return nil
  }

  static func httpURL(from raw: String) -> String? {
    let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    guard
      let url = URL(string: trimmed),
      let scheme = url.scheme?.lowercased(),
      scheme == "http" || scheme == "https",
      url.host != nil
    else { return nil }
    return url.absoluteString
  }

  static func firstHTTPURL(in text: String) -> String? {
    if let direct = httpURL(from: text) { return direct }
    guard let detector = try? NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue) else {
      return nil
    }
    let range = NSRange(text.startIndex..., in: text)
    guard let match = detector.firstMatch(in: text, options: [], range: range), let url = match.url else {
      return nil
    }
    return httpURL(from: url.absoluteString)
  }
}

private final class ResumeOnce: @unchecked Sendable {
  private var done = false
  private let lock = NSLock()

  func run(_ body: () -> Void) {
    lock.lock()
    let first = !done
    done = true
    lock.unlock()
    if first { body() }
  }
}

struct ShareAPIError: LocalizedError {
  let status: Int
  let message: String
  var errorDescription: String? { message }
}

enum ShareAPI {
  static func get(path: String, base: String, token: String) async throws -> Data {
    try await send(path: path, base: base, token: token, method: "GET", body: nil)
  }

  static func post(path: String, base: String, token: String, body: [String: Any]) async throws -> Data {
    let data = try JSONSerialization.data(withJSONObject: body)
    return try await send(path: path, base: base, token: token, method: "POST", body: data)
  }

  private static func send(
    path: String,
    base: String,
    token: String,
    method: String,
    body: Data?
  ) async throws -> Data {
    guard let url = URL(string: base + path) else {
      throw ShareAPIError(status: 0, message: "ShareBetter's address is missing.")
    }
    var request = URLRequest(url: url)
    request.httpMethod = method
    request.timeoutInterval = 20
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    if let body {
      request.httpBody = body
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    }
    let data: Data
    let response: URLResponse
    do {
      (data, response) = try await URLSession.shared.data(for: request)
    } catch {
      throw ShareAPIError(status: 0, message: "ShareBetter couldn't be reached.")
    }
    let status = (response as? HTTPURLResponse)?.statusCode ?? 0
    guard (200..<300).contains(status) else {
      let message = (try? JSONSerialization.jsonObject(with: data) as? [String: Any])?["error"] as? String
      throw ShareAPIError(status: status, message: message ?? "Something went wrong.")
    }
    return data
  }
}

struct PairPayload: Decodable {
  struct Person: Decodable {
    let id: String
    let displayName: String
  }
  struct Category: Decodable {
    let id: String
    let name: String
  }
  let partner: Person?
  let categories: [Category]
}

enum SharePriority: String, CaseIterable, Identifiable {
  case immediate, high, medium, low
  var id: String { rawValue }
  var label: String {
    switch self {
    case .immediate: return "Immediate"
    case .high: return "High"
    case .medium: return "Medium"
    case .low: return "Low"
    }
  }
  var color: Color {
    switch self {
    case .immediate: return Color(red: 225 / 255, green: 29 / 255, blue: 46 / 255)
    case .high: return Color(red: 249 / 255, green: 115 / 255, blue: 22 / 255)
    case .medium: return Color(red: 34 / 255, green: 197 / 255, blue: 94 / 255)
    case .low: return Color(red: 59 / 255, green: 130 / 255, blue: 246 / 255)
    }
  }
}

@MainActor
final class ShareModel: ObservableObject {
  @Published var link: String?
  @Published var phase: Phase = .loading
  @Published var partnerName: String?
  @Published var categories: [PairPayload.Category] = []
  @Published var categoryId: String?
  @Published var priority: SharePriority?
  @Published var forMe = false
  @Published var note = "" {
    didSet {
      if note.count > 280 { note = String(note.prefix(280)) }
    }
  }
  @Published var newCategory = "" {
    didSet {
      if newCategory.count > 40 { newCategory = String(newCategory.prefix(40)) }
    }
  }
  @Published var errorMessage: String?
  @Published var sending = false

  private let extensionContext: NSExtensionContext?
  private var token: String?
  private var apiBase: String?
  private var partnerId: String?

  enum Phase { case loading, signedOut, ready }

  init(extensionContext: NSExtensionContext?) {
    self.extensionContext = extensionContext
  }

  var canSend: Bool {
    link != nil && categoryId != nil && priority != nil && !sending && phase == .ready
  }

  var linkHost: String {
    guard let link, let host = URL(string: link)?.host else { return "No link in this share" }
    return host
  }

  func start() async {
    link = await ShareLoader.link(from: extensionContext)
    guard let session = ShareSession.load() else {
      phase = .signedOut
      return
    }
    token = session.token
    apiBase = session.apiBase
    await loadPair()
  }

  func cancel() {
    extensionContext?.cancelRequest(
      withError: NSError(domain: NSCocoaErrorDomain, code: NSUserCancelledError)
    )
  }

  func addCategory() async {
    let name = newCategory.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !name.isEmpty, let token, let apiBase else { return }
    errorMessage = nil
    do {
      let data = try await ShareAPI.post(
        path: "/api/categories",
        base: apiBase,
        token: token,
        body: ["name": name]
      )
      let created = try shareDecoder().decode(CategoryResponse.self, from: data)
      let category = PairPayload.Category(id: created.category.id, name: created.category.name)
      if !categories.contains(where: { $0.id == category.id }) {
        categories.append(category)
      }
      categoryId = category.id
      newCategory = ""
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  func send() async {
    guard canSend, let link, let categoryId, let priority, let token, let apiBase else { return }
    sending = true
    errorMessage = nil
    let save = forMe || partnerId == nil
    var body: [String: Any] = [
      "url": link,
      "categoryId": categoryId,
      "priority": priority.rawValue,
      "mode": save ? "save" : "share",
      "note": note.trimmingCharacters(in: .whitespacesAndNewlines),
    ]
    if !save, let partnerId {
      body["recipientId"] = partnerId
    }
    do {
      _ = try await ShareAPI.post(path: "/api/items", base: apiBase, token: token, body: body)
      extensionContext?.completeRequest(returningItems: [], completionHandler: nil)
    } catch {
      sending = false
      errorMessage = error.localizedDescription
    }
  }

  private func loadPair() async {
    guard let token, let apiBase else {
      phase = .signedOut
      return
    }
    do {
      let data = try await ShareAPI.get(path: "/api/pair", base: apiBase, token: token)
      let pair = try shareDecoder().decode(PairPayload.self, from: data)
      partnerId = pair.partner?.id
      partnerName = pair.partner?.displayName
      categories = pair.categories
      forMe = pair.partner == nil
      phase = .ready
    } catch let error as ShareAPIError where error.status == 401 {
      phase = .signedOut
    } catch {
      errorMessage = error.localizedDescription
      phase = .ready
    }
  }
}

private func shareDecoder() -> JSONDecoder {
  let decoder = JSONDecoder()
  decoder.keyDecodingStrategy = .convertFromSnakeCase
  return decoder
}

private struct CategoryResponse: Decodable {
  struct Category: Decodable {
    let id: String
    let name: String
  }
  let category: Category
}

@objc(ShareViewController)
final class ShareViewController: UIViewController {
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(red: 0.961, green: 0.965, blue: 0.973, alpha: 1)
    let host = UIHostingController(rootView: ShareSheet(extensionContext: extensionContext))
    host.view.backgroundColor = view.backgroundColor
    addChild(host)
    host.view.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(host.view)
    NSLayoutConstraint.activate([
      host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      host.view.topAnchor.constraint(equalTo: view.topAnchor),
      host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
    ])
    host.didMove(toParent: self)
    preferredContentSize = CGSize(width: 0, height: 560)
  }
}
