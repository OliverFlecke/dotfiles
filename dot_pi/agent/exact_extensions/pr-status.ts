import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

// Footer status: the open PR for the current branch as an OSC 8 link, plus CI and merge state. Uses gh, so GitHub only; anywhere else it shows nothing.
export default function (pi: ExtensionAPI) {
	async function refresh(ctx: ExtensionContext) {
		const r = await pi.exec("gh", ["pr", "view", "--json", "number,url,isDraft,mergeable,mergeStateStatus,statusCheckRollup"], { cwd: ctx.cwd, timeout: 5000 });
		if (r.code !== 0) return ctx.ui.setStatus("pr-status", undefined);
		const pr = JSON.parse(r.stdout);
		const checks = (pr.statusCheckRollup ?? []).map((c: any) => c.conclusion || c.state || c.status);
		const failed = checks.some((s: string) => ["FAILURE", "ERROR", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE"].includes(s));
		const pending = checks.some((s: string) => !["SUCCESS", "NEUTRAL", "SKIPPED", "FAILURE", "ERROR", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE"].includes(s));
		const ci = failed ? "✗ CI" : pending ? "◌ CI" : checks.length ? "✓ CI" : "";
		// shortcut: "conflicting" is the only merge blocker shown; required reviews and branch protection are not, add if needed
		const merge = pr.mergeable === "CONFLICTING" ? "✗ conflicts" : pr.mergeable === "MERGEABLE" && !pr.isDraft && !failed ? "✓ mergeable" : pr.isDraft ? "draft" : "";
		const parts = [`PR #${pr.number}`, ci, merge].filter(Boolean).join(" · ");
		ctx.ui.setStatus("pr-status", ctx.ui.theme.fg("accent", `\x1b]8;;${pr.url}\x07${parts}\x1b]8;;\x07`));
	}

	// CI runs start after the turn ends, so poll to pick up their results
	let timer: ReturnType<typeof setInterval> | undefined;
	pi.on("session_start", async (_e, ctx) => {
		refresh(ctx);
		clearInterval(timer);
		timer = setInterval(() => refresh(ctx).catch(() => {}), 60_000); // a failed poll keeps the last status
	});
	pi.on("turn_end", async (_e, ctx) => refresh(ctx));
	pi.on("session_shutdown", async () => clearInterval(timer));
}
