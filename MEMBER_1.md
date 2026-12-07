# Member 1 transition hover inspection

The SVG canvas shows two hover labels on each visible transition with an `interaction` object. **Condition** shows Trigger, Guard, and any inherited enabling conditions supplied by the model. **Action** shows Precode, Name, Behavior, and Postcode. Each missing, empty, or whitespace-only field appears as `-`. The original edge-path tooltip still shows the endpoints and optional display label. Legacy transitions retain that edge-path tooltip.

The labels use native SVG `<title>` tooltips and follow the longest visible route segment. The renderer shifts each pair vertically to clear visible state boxes and collapsed-region proxies. This adjustment uses the current node bounds at draw time. Edge routes, layout coordinates, and saved geometry use the existing editor paths.

## Proposed interaction contract

The optional `interaction` property lives on each edge in external JSON and saved documents. The saved format stays at schema version `1.0`. Import and saved-document load read the same fields, and the visible projection carries the interaction on the original edge ID when collapse redirects its endpoints.

```json
{
  "id": "reserve",
  "source": "queued",
  "target": "reserved",
  "label": "Reserve inventory",
  "interaction": {
    "condition": {
      "trigger": "workerAvailable",
      "guard": "stock > 0",
      "inheritedEnablingConditions": ["inventoryEnabled"]
    },
    "action": {
      "precode": "auditStart()",
      "name": "reserve",
      "behavior": "reserve(itemId: ItemId): Reservation",
      "postcode": "auditEnd()"
    }
  }
}
```

Both sections and all fields inside them are optional. Values are strings except for inherited enabling conditions, which are an ordered array of strings. The model supplies those conditions in display order. Behavior is plain display text and can contain an operation signature or a process-algebra reference such as `DispatchProcess`. The interface currently carries no reference identity or behavior kind. Import and load ignore malformed optional values.

## Member 2 integration

- Use the nearest `[data-edge-id]` to resolve the underlying edge and `[data-transition-label]` to identify its Condition or Action target. The two target values are `condition` and `action`.
- Edit the action name by replacing `interaction.action.name` immutably on the corresponding edge in the document. Preserve the other action fields, the condition object, and the edge's ID and layout. If the action object is absent, create it during the edit. The hover uses the projected document value and refreshes from the next render.
- Treat `edge.label` as independent display text. Use a separate typed field if a later feature needs a resolvable reference or a behavior kind. Confirm that extension with the data producer before changing import and saved-document loading.

## Testing on Windows

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open the URL printed by Vite. Use **Import External JSON** with `demos/hover-inspection.json`. Follow the states from Idle to Done to see the complete guarded interaction, missing fields, operation signature, process-algebra reference, inherited conditions, and legacy transition in that order. Hover each Condition and Action label, then hover the legacy arrow. Save and reopen the JSON to check that the inspection data survives. Click an arrow to select it, drag a node or bend, and check that the hover labels follow the rendered route.

## Final verification

- Manual browser check by Member 1 on December 7, 2026. The complete guarded demo showed Trigger `requestReceived` and Guard `request.isValid`. The Action tooltip showed Precode `auditStart()`, Name `checkRequest`, Behavior `validate(request)`, and Postcode `auditEnd()`.
- Automated verification on Windows. All 88 tests passed across 10 files, and the production build passed. The tests cover missing and whitespace-only values, inherited conditions, operation signatures, process references, legacy transitions, save and reopen, redirected edges, and state-box clearance on a short transition.
- A headless Chrome check of the production build verified the remaining demo titles, label clearance from state boxes, pointer entry and exit, Save JSON and reopen, and the visibility of internal and redirected transitions in a collapsed region. Pointer exit was checked through the browser's hover state. Native tooltip dismissal timing was outside that check.
- Native SVG tooltip timing and multiline presentation depend on the browser. Dense diagrams can still place labels from different transitions over one another or shift a label pair farther from its edge. Fit View uses the diagram geometry and can place a shifted label near the viewport boundary.
