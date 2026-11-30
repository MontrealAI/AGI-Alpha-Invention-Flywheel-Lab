# Engineering flagship: prospective qualification probe

Registered on 2026-11-29 before constructing or running the probe. Parent source:
`73f68cf9adf63053202fe4027fb519944f712303` (draft PR #630).

## Decision and unchanged objective

The candidate must earn a consequential accepted productive outcome, operating
rights, actual complete-cost returns and an earned-funded successor. Neither a
competition pool, this prototype nor passing its checks qualifies that outcome.
The three distinct funded directions remain engineering, quantum compilation
and geothermal mapping; this probe investigates the engineering selection.

Three engineering routes were checked before choosing the executable probe:

1. PLE data-hall quantity takeoff: a concrete externally defined task, but actual
   input files require authorized gated-dataset access. Public smoke tests only
   exercise connectivity. No entry, access request or model billing is authorized.
2. EnergyPlus cooling-tower diagnosis (#11823): a real public defect with inputs,
   already closed on November 11. A current corrected engine is an incumbent;
   reproducing an old failure cannot establish a new capability gap.
3. IfcOpenShell #10013: an open public request for headless component placement
   with simultaneous geometric constraints. Its cabinet example specifies wall
   alignment, 100 mm floor offset and a 2 mm neighbour gap. This supplies a real
   requested technical interface, but no accepted work order or paid demand.

Choose (3) for the smallest executable test of a productive gap. Test the strong
conventional route first: rigid registration / linear algebra, existing CAD
assembly solving, and native IfcOpenShell placement and geometry. Do not invent
an additional Omega-specific solver unless the complete ordinary route fails.

## Frozen scope and acceptance

Implement an explicitly limited named **oriented plane-mate** interface. Each
source plane has a local point and outward normal; its target has a world point
and outward normal. A mate requires opposite normals and signed separation along
the target normal equal to the supplied offset. All input lengths use the declared
`m` or `mm`; output translations are SI metres. This is a subset of #10013, not
the entire requested arbitrary-constraint system or automatic feature extraction.

JSON input schema `frontier-ifc-plane-probe/v1`: `schema`, `length_unit`,
`linear_tolerance`, `angular_tolerance_rad`, and `mates`; each mate has `name`,
`source` and `target` (each `point` and `normal`), and `offset`.
Reject non-finite values, zero normals and unsupported units/structures. Return
`status` (`solved`, `underconstrained` or `conflict`), `transform_m` only for a
unique accepted placement, and explicit numerical diagnostics. Never apply an
underconstrained/conflicting result to IFC. No geometry resizing or reflection.

The independent checker will use the public cabinet offsets with visibly
authored box geometry, not a customer's model. It will test world rotations and
translations, changed local origins, m/mm equivalence, redundant mates,
contradictory offsets/normals, insufficient constraints, reflection rejection,
near-degenerate normals and invalid numeric input. The numerical test tolerance
is an authored implementation setting (1e-6 m / 1e-6 rad), not a commercial
budget or a professional certification threshold. A fixed seeded family of 24
world/local-frame changes is finite test coverage, not statistical population
validation or a hidden official benchmark.

Use the existing IfcOpenShell API to write and reopen an IFC4 assembly. Verify
the actual exported placement, geometry, GlobalIds and metre/millimetre units.
Check collision/clearance independently and report it separately from mate
satisfaction; collision must not silently change the explicit mates. Include a
deliberate interfering obstacle. Compare at least the base cabinet outcome with
the installed CadQuery assembly solver. Conventional methods have equal access
to inputs, construction, checking and reuse.

## Execution, economics and retention

Use included coding/reasoning and local CPU tools. This is an assistant-built
public-spec probe outside the released HARNESS numerical DSL. It is not an
autonomous HARNESS engineering run, an official PLE result, a human productivity
study, requester acceptance or safe-to-build engineering certification. Local
fixtures are authored and all generated cases are disclosed after execution.

Record source/dependency versions and hashes, actual wall/CPU observations and
all failed commands/checks. No retries may erase failures. Research, construction,
review, hardware and model economic costs remain unknown where unmeasured. No
new financial ledger, purchases, paid API, customer outreach, submission,
settlement, merge or deployment occurs in this probe.

If the complete conventional route satisfies the scoped technical outcome,
retain its useful instrument but do not claim a new frontier-enabled gap or
causal Omega advantage. If it fails, preserve the precise counterexample and
construct only what the failed requirement needs. Engineering flagship status
remains unearned without independent beneficiary acceptance, rights, full costs,
actual returns and a causally stronger distinct successor. This scoped result
cannot prove that all physical-engineering opportunities are impossible.

## Primary sources

- https://github.com/IfcOpenShell/IfcOpenShell/issues/10013
- https://cadquery.readthedocs.io/en/stable/assy.html
- https://docs.ifcopenshell.org/autoapi/ifcopenshell/api/geometry/edit_object_placement/index.html
- https://docs.ifcopenshell.org/ifcopenshell-python/geometry_tree.html
- https://github.com/google-research/ple/tree/5cf736f8b6e6f28eea71cae52de0c3bedaa88fa2
- https://huggingface.co/datasets/google/physical-engineerings-last-exam
- https://github.com/NatLabRockies/EnergyPlus/issues/11823
