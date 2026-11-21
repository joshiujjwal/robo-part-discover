# ADR-0002: Goal-first robot planning

**Status:** Accepted

## Context

A robot's morphology does not determine its mission. Selecting a board and
actuators directly from "humanoid" silently chooses requirements and hides
architecture alternatives. Parts and generated artifacts also need evidence
that remains consistent across design changes.

## Decision

Clarify mission and hard/soft requirements, compare architectures, then expose
subsystem choices before parts. Use deterministic, evidence-backed eligibility
and compatibility rules. AI may propose interpretations, not engineering facts.
Unknown facts remain explicit. Preserve decisions in versioned project snapshots.

Begin with reviewed indoor wheeled and tabletop torso configurations. Until a
complete template has reviewed evidence, expose it only for exploration.
Keep walking humanoids exploration-only. Use dated supplier observations and
private-by-default saves. Defer firmware, wiring, simulation and ordering.

## Consequences

Discovery remains useful without supplier or LLM credentials. Catalog review is
a release gate and can limit coverage. Compatibility reports must disclose
scope; they are not safety certificates or physical testing evidence.
