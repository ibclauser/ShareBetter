import SwiftUI

struct ShareSheet: View {
  @StateObject private var model: ShareModel

  init(extensionContext: NSExtensionContext?) {
    _model = StateObject(wrappedValue: ShareModel(extensionContext: extensionContext))
  }

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 14) {
        header
        if let errorMessage = model.errorMessage {
          Text(errorMessage)
            .font(.footnote)
            .foregroundStyle(Color(red: 0.882, green: 0.114, blue: 0.180))
        }
        content
      }
      .padding(16)
    }
    .background(Color(red: 0.961, green: 0.965, blue: 0.973))
    .task { await model.start() }
  }

  private var header: some View {
    HStack {
      Text("ShareBetter")
        .font(.headline)
      Spacer()
      Button("Cancel") { model.cancel() }
        .font(.body.weight(.semibold))
        .foregroundStyle(.primary)
    }
  }

  @ViewBuilder
  private var content: some View {
    switch model.phase {
    case .loading:
      ProgressView("Opening the link…")
        .frame(maxWidth: .infinity, minHeight: 120)
    case .signedOut:
      Text("Open ShareBetter and sign in once. Then share the link again.")
        .font(.body)
    case .ready:
      if model.link == nil {
        Text("This share doesn't include a link. ShareBetter can take a web address, or text that contains one.")
          .font(.body)
      } else {
        form
      }
    }
  }

  private var savingForMe: Bool {
    model.forMe || model.partnerName == nil
  }

  private var destinationLabel: String {
    if let partnerName = model.partnerName, !model.forMe {
      return "Sending to \(partnerName)"
    }
    if model.partnerName == nil {
      return "This saves for you until you're paired."
    }
    return "Saving for me"
  }

  private var sendLabel: String {
    if model.sending { return savingForMe ? "Saving…" : "Sending…" }
    if savingForMe { return "Save for me" }
    return "Send to \(model.partnerName ?? "them")"
  }

  private var form: some View {
    VStack(alignment: .leading, spacing: 14) {
      Text(model.linkHost)
        .font(.subheadline)
        .foregroundStyle(.secondary)
        .lineLimit(2)

      Text(destinationLabel)
        .font(.caption.weight(.semibold))
        .foregroundStyle(.secondary)
      HStack {
        if let partnerName = model.partnerName {
          Choice(title: partnerName, selected: !model.forMe) { model.forMe = false }
        }
        Choice(title: "Save for me", selected: model.forMe || model.partnerName == nil) {
          model.forMe = true
        }
      }

      Text("Category")
        .font(.caption.weight(.semibold))
        .foregroundStyle(.secondary)
      FlexibleChoices(categories: model.categories, selected: model.categoryId) { id in
        model.categoryId = id
      }
      HStack {
        TextField("New category", text: $model.newCategory)
          .textFieldStyle(.roundedBorder)
        Button("Add") { Task { await model.addCategory() } }
          .disabled(model.newCategory.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
      }

      Text("Priority")
        .font(.caption.weight(.semibold))
        .foregroundStyle(.secondary)
      VStack(spacing: 8) {
        HStack(spacing: 8) {
          PriorityButton(priority: .immediate, selected: model.priority) { model.priority = $0 }
          PriorityButton(priority: .high, selected: model.priority) { model.priority = $0 }
        }
        HStack(spacing: 8) {
          PriorityButton(priority: .medium, selected: model.priority) { model.priority = $0 }
          PriorityButton(priority: .low, selected: model.priority) { model.priority = $0 }
        }
      }

      Text("Note")
        .font(.caption.weight(.semibold))
        .foregroundStyle(.secondary)
      TextField("Optional", text: $model.note)
        .textFieldStyle(.roundedBorder)

      Button(action: { Task { await model.send() } }) {
        Text(sendLabel)
          .font(.headline)
          .frame(maxWidth: .infinity)
          .padding(.vertical, 12)
          .background(Color(red: 1, green: 0.882, blue: 0.290))
          .foregroundStyle(Color(red: 0.071, green: 0.078, blue: 0.090))
          .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
      }
      .disabled(!model.canSend)
      .opacity(model.canSend ? 1 : 0.55)
    }
  }
}

private struct Choice: View {
  let title: String
  let selected: Bool
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      Text(title)
        .font(.subheadline.weight(.semibold))
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(selected ? Color(red: 0.071, green: 0.078, blue: 0.090) : Color.white)
        .foregroundStyle(selected ? Color.white : Color.primary)
        .clipShape(Capsule())
    }
  }
}

private struct FlexibleChoices: View {
  let categories: [PairPayload.Category]
  let selected: String?
  let onSelect: (String) -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      if categories.isEmpty {
        Text("Add the first category below.")
          .font(.footnote)
          .foregroundStyle(.secondary)
      }
      ForEach(categories, id: \.id) { category in
        Button(category.name) { onSelect(category.id) }
          .font(.subheadline.weight(.semibold))
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.horizontal, 12)
          .padding(.vertical, 10)
          .background(selected == category.id ? Color(red: 0.071, green: 0.078, blue: 0.090) : Color.white)
          .foregroundStyle(selected == category.id ? Color.white : Color.primary)
          .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
      }
    }
  }
}

private struct PriorityButton: View {
  let priority: SharePriority
  let selected: SharePriority?
  let onSelect: (SharePriority) -> Void

  var body: some View {
    Button(priority.label) { onSelect(priority) }
      .font(.subheadline.weight(.bold))
      .frame(maxWidth: .infinity)
      .padding(.vertical, 10)
      .background(priority.color)
      .foregroundStyle(.white)
      .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: 12, style: .continuous)
          .stroke(Color.black, lineWidth: selected == priority ? 2 : 0)
      )
  }
}
