/**
 * Deny rules mirroring the Claude Code permissions.deny list.
 * Enforced on every tool_call, so it does not depend on the model complying.
 * Bash checks are heuristic (see README-style notes in the summary): they catch
 * the common forms, not every shell trick. Real isolation needs a sandbox.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Glob patterns matched anywhere in the path (like Claude's **/ prefix).
export const DENY_PATHS = [
	".env", ".env.local*", ".env.prod*", ".env.stag*", ".env.acc*", ".envrc",
	"*.pem", "*.p12", "*.jks", "*.pfx", "*.keystore", "*.key",
	".aws/**", ".ssh/**", ".npmrc", ".pypirc",
];

// Commands blocked when they start a shell segment (path prefix ignored).
export const DENY_CMDS = [
	"printenv", "env", "ssh", "scp", "rsync", "aws", "gcloud", "az", "kubectl", "helm", "pg_dump",
];

const FILE_TOOLS = ["read", "write", "edit", "ls", "find", "rg"];

const toRe = (glob: string) =>
	new RegExp(
		"(^|/)" +
			glob
				.replace(/[.+^${}()|[\]\\]/g, "\\$&")
				.replace(/\*\*/g, "\u0000")
				.replace(/\*/g, "[^/]*")
				.replace(/\u0000/g, ".*") +
			"$",
	);

const denyRes = DENY_PATHS.map(toRe);
const isDeniedPath = (p: string) => denyRes.some((re) => re.test(p));

export function check(toolName: string, input: Record<string, unknown>): string | undefined {
	if (toolName === "bash") {
		const cmd = String(input.command ?? "");
		// Each simple command: split on separators, subshells and backticks.
		for (const seg of cmd.split(/[;&|\n`()$]+/)) {
			const words = seg.trim().split(/\s+/).filter((w) => w && !/^\w+=/.test(w));
			const first = words[0]?.replace(/^.*\//, "");
			if (first && DENY_CMDS.includes(first)) return `Blocked command: ${first}`;
		}
		// Any argument that names a protected file (e.g. `cat .env`).
		for (const word of cmd.split(/\s+/)) {
			const w = word.replace(/["']/g, "");
			if (w && isDeniedPath(w)) return `Blocked: command touches protected path ${w}`;
		}
		return undefined;
	}
	if (FILE_TOOLS.includes(toolName) && typeof input.path === "string" && isDeniedPath(input.path)) {
		return `Blocked: ${input.path} is a protected path`;
	}
	return undefined;
}

export default function (pi: ExtensionAPI) {
	pi.on("tool_call", async (event) => {
		const reason = check(event.toolName, event.input as Record<string, unknown>);
		return reason ? { block: true, reason } : undefined;
	});
}
