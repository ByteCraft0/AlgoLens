# Security policy

Current development line: 5.0.0 release candidate. Maintenance is best effort; no support SLA or released 5.0.x version is implied.

Report vulnerabilities privately through [GitHub private vulnerability reporting](https://github.com/ByteCraft0/AlgoLens/security/advisories/new) if enabled, or contact algolens.5.0@gmail.com. Do not include credentials, real user records or exploit details in public issues. Describe affected version, component, impact and a minimal reproduction using your own authorized test environment. Do not test against other users or production accounts without authorization.

Frontend configuration contains only public client settings. Privileged keys belong exclusively in server-side environments. RLS, private storage and authenticated deletion are defense layers, not guarantees. Run destructive backend verification only on the designated isolated test project with its explicit safety controls; never on the existing application project.

Public Java execution remains disabled: WasmGC object heap has no enforceable browser byte ceiling. C/C++ compiler host memory is not fully bounded either. Runtime timeouts and sandboxing reduce risk but do not guarantee resource safety. Educational JS is a subset, not arbitrary JavaScript. Runtime assets require network access on first installation. Enforced bundle budgets passed; original CSS and coverage improvement targets remain unmet. Local browser and owner-reported email acceptance passed; production document headers, hosted CI and owner-reported runtime acceptance passed. Public email capacity and backend source equivalence remain unverified.

See [current release gates](docs/P08_FINAL_RELEASE_GATE_MATRIX.md) and [runtime security](docs/P08_RUNTIME_SECURITY_ARCHITECTURE.md).
