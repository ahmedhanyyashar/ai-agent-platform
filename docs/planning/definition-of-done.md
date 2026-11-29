## A slice is done when

- The acceptance written in the slice, and the acceptance of every requirement it cites, is demonstrated.
- Tests at the slice's verification layers pass in the pipeline.
- Every new route or data path appears in the two-account isolation suite, and every new path that handles a credential is covered by the credential scan.
- Data changes are backward compatible: add first, remove in a later slice.
- The slice's signals exist: reason codes, correlation ids, and the measures its quality targets need.
- Interface content and states follow the experience notes where the slice has an interface, and each of loading, empty, error and partial is handled.
- Anything wrong found in the definition, design or experience notes is raised as a change request, not fixed in place.
- The slice note records its status and the evidence.

## An increment is done when

- Every slice in it is done.
- Its exit criteria in the [order](order.md) section are demonstrated on staging.
- The pipeline is green and the suites scheduled for it in the [verification plan](verification-plan.md) section have run.
- Open change requests that block later slices are recorded in the [inputs](inputs.md) section.

## Handling change

- A change request goes to the stage that owns the item. A slice that is blocked by one stays open and notes "confirmed with CR-n".
- A slice larger than its class is split before work continues, and the order is rechecked.
- A spike that fails is closed with its "if no" outcome, and the affected design decision is reopened as a change request for the design.
- Unfinished work at the end of a time box returns to planning; it is not extended (PD-2).

Reviewed against: 7c46060
