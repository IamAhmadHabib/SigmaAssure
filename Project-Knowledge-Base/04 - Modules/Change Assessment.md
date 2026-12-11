---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - modules
  - replay
---

# Change Assessment

## Library impact

Use identical EVTX, labels, mapping and matcher for both library snapshots. A case has coverage when at least one evaluated rule in the corresponding declared snapshot triggers on the event or attributed case. Report case-level gains, losses, existing overlap with rule IDs and changes in alerts on quiet cases. Publish total labeled cases, resolved comparisons and unresolved cases. Track incomplete rule loading so a confirmed hit and an unproven no-hit remain distinguishable.

## Mapping and Sysmon changes

A mapping comparison holds EVTX, rule snapshots and matcher fixed and varies only the mapping. A Sysmon comparison holds rule/matcher/mapping, guest build and approved benign reference activity fixed and uses paired attributable recordings under two configurations. Log observed raw field presence, mapped availability, rules that use the field and detections that actually changed. Different runs may vary in benign details. Record comparability, disclose uncontrolled changes and make inconclusive cases visible.

See [[Functional Requirements]], [[Database Design]], [[Testing Strategy]] and [[Rule Engineering Studio]].
