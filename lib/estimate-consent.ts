/** Versioned legal terms shown when a customer authorizes further repair work. */
export const ESTIMATE_CONSENT_VERSION = 'gt-work-auth-v1';

export const ESTIMATE_CONSENT_TERMS = `I authorize Green Torque Hybrid/EV Repair (“the Shop”) to perform the further service / additional repair described in this estimate on my vehicle.

I confirm that:
1. Diagnosis has been completed and I have reviewed this estimate.
2. I understand the described work, estimated cost, and that parts/labor may vary if additional issues are found (the Shop will seek new approval before that extra work).
3. I grant the Shop permission to operate, inspect, disassemble as needed, and repair my vehicle for the approved work.
4. I accept financial responsibility for the approved estimate amount and any previously disclosed diagnosis charge.
5. Typing my full legal name below is my electronic signature and has the same effect as a handwritten signature.
6. This authorization is final for this estimate once submitted and cannot be edited.`;

export function normalizePersonName(value: string) {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}
