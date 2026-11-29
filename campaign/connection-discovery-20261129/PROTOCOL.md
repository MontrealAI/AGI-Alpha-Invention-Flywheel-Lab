# Capacity offers from a limited-disclosure research envelope

Registered before the numeric construction, 2026-11-29.

## Consequential possibility

An applicant should be able to turn a rejected large-load request into a concrete
alternative without receiving a utility's complete network and dispatch model.
The missing means tested here is an executable offer envelope: an operator
publishes a small set of source-bound feasible demand vertices; an applicant
constructs a blend of vertices; the operator reconstructs and checks the dispatch.
The construction compares a companion load, an explicitly offered topology mode,
and relocation when permitted. It must not continue selling a companion that a
stronger permitted alternative makes unnecessary.

This uses established convex projection and feasible operating region methods.
It is not a claim to have invented convexity, operating envelopes, or privacy.
The proposed productive arrangement is a reusable, independently replayable
operator/applicant interface. Actual utility consent, data access, interconnection
rights, customer demand, price, confidentiality and profit remain unestablished.

## Fixed inputs and permission arms

Use the Microsoft GridSFM Maryland 16h model at revision
`2d770f48cb79cd8e5eae662a780edcb3ecec6c14`, SHA-256
`d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410`.
Existing demands/generation/limits are unchanged. Research physics is the
lossless linear DC model used by CAPACITY GENESIS; no AC interpolation or physical
grid guarantee is inferred. Ports are added target load and optional companion
load, in MW. Source operator has full network; constructor receives only public
envelope JSON and its expected digest. This is an actual code/data boundary in a
public research replay, not a formal secrecy guarantee.

Three offered modes: original topology, target82/helper80; open original branch63,
target82/helper80; original topology, relocated target20/helper80. Modes may never
be convexly blended. A caller selects allowed modes explicitly. Availability in
a file is not real switching/siting authority.

## Construction and strongest control

Enumerate the two-dimensional projected feasible polytope with full-model support
LPs. Store one operator dispatch witness for each published vertex. Refine every
facet until its outward support gap is at most 1e-7 MW (floating-point numerical
criterion), at most 256 support solves per mode; report unresolved if exhausted.
Allow finite vertices selected by LP degeneracy; remove collinear hull points.

Applicant objective: for an exactly specified target load, minimize companion
load across each explicitly permitted mode. Among equal-helper answers use the
declared order original, switch, relocate. Compare every answer against a
full-information LP with identical target, mode and constraints. A feasible point
must carry convex weights; replay its full dispatch from operator-held vertices
and verify all balance, Ohm, generation, thermal and angle constraints directly.

Fixed use cases: target1000MW,1150MW,1250MW. Show original-only, fixed-site with
switch allowed, and relocation-allowed alternatives. Requests above the offered
region must be refused instead of extrapolated.

## Challenge set and retention

For each mode: all vertices, all edge midpoints, inward and outward perturbations
of each edge midpoint, and 200 seeded random requests in the bounding rectangle
extended by 10%. Compare membership with full-model feasibility. Constructor
requests must include finite nonnegative values and known explicitly permitted
modes. Check unknown modes, NaN/infinity, stale digest, altered vertex and attempts
to combine vertices across modes. If none of the modes supports a request,
declare no offered construction, not universal impossibility.

Retain source hashes, constructor, generator, independent direct physical checker,
compact envelope, witnesses and results. Record support solve counts/time and
replay errors. No model API call, purchase, financial transaction or real utility
action is included. Complete commercial costs are not measured; CPU/wall-time
telemetry does not stand in for them.
