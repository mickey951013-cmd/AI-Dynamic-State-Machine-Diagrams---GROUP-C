# Group C · Member 4: Reference Windows and Nested References

## Implemented Features

- Open referenced state machines in independent browser windows.
- Open named references from the Behavior context menu.
- Integrate with Member 2's Behavior context menu.
- Integrate with Member 3's Reference Registry.
- Support nested references.
- Share the same model ID across reference windows.
- Automatically register reference definitions from imported JSON.
- Display error messages for missing references and blocked popups.

## How to Run

```bash
npm install
npm run dev
```

## Demonstration

1. Open the application.
2. Click Import External JSON.
3. Import `demo-data/member4-demo.json`.
4. Right-click the Process Order transition.
5. Click `ref ProcessOrder`.
6. In the new window, right-click the `ref ValidateOrder` transition.
7. Click the reference to open another state machine window.

## Validation

- Reference window unit tests passed.
- Reference registry unit tests passed.
- Sequence graph unit tests passed.
- TypeScript compilation and production build passed.
- Nested reference windows were successfully tested in the browser.

## Limitations

- The current process-algebra converter supports simplified sequential expressions rather than the complete PA grammar.
- Reference definitions are stored in browser localStorage.
- Automatic live synchronization between open windows is not implemented.

## Integration

Member 2, Member 3, and Member 4 functionality has been integrated into the `integration/member4-references` branch.