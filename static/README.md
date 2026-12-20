# Qeelnote Custom UI

Run `npm ci`, `npm test` and `npm run build` from this directory. Each npm workspace emits a self-contained build under its own build directory. Run `npm run build --workspace panel-ui` to rebuild a single surface after installing dependencies here.

All three entry points import the same React UI and typed bridge client in register-ui/src. The host determines the initial view. Use the Forge development installation for live checks. Opening a built file outside Atlassian cannot supply the authenticated bridge context.

The tests replace the bridge only in Vitest. Production uses the resolver envelope and the viewer’s theme. A decision must be confirmed through the form. Digest generation previews Markdown without publishing.

From the repository root run `npm run verify` and `npm run seed:dry-run`. The backend lane’s gate 8 checks for tracked static changes. It does not validate these packages. Run the frontend checks above separately.
