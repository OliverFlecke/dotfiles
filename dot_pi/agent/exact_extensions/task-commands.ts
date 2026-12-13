// /review, /feature and /implement: structured coding flows.
// Replaces the prompt templates of the same names. /implement and /feature complete .task/*.md paths.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { AutocompleteItem } from "@earendil-works/pi-tui";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const taskFiles = (prefix: string): AutocompleteItem[] | null => {
	let names: string[] = [];
	try {
		names = readdirSync(join(process.cwd(), ".task")).filter((f) => f.endsWith(".md"));
	} catch {
		return null; // no .task directory in this repo
	}
	const items = names.map((f) => ({ value: `.task/${f}`, label: f }));
	const filtered = items.filter((i) => i.value.startsWith(prefix));
	return filtered.length > 0 ? filtered : null;
};

const review = (focus: string) => `Review the current code changes with an independent subagent.

1. Determine the scope: staged + unstaged changes (\`git diff HEAD\`). If empty, use the last commit (\`git show HEAD\`). Say which one you used.
2. Launch ONE subagent (fresh context, do not share your reasoning) with the diff and this brief: review for correctness, security, error handling, edge cases, missing or weak tests, and unnecessary code. Focus: ${focus || "all of these"}. Ask for findings ranked by severity, each with file:line, why it matters, and a concrete fix. No praise, no style nits unless they hide a bug.
3. Read the subagent's findings yourself and verify each one against the code. Drop false positives and say which you dropped and why.
4. Report the verified findings ranked by severity. Do not edit code unless the user asks.`;

const feature = (desc: string) => `Plan this feature with me, iteratively. Do NOT write code yet.

Feature: ${desc}

1. Read the code this touches (callers, tests, config, docs). Ask me only what you cannot infer. Smallest version that does the core job; list features you are skipping.
2. Write the plan to \`.task/<kebab-case-name>.md\` in the repo root (create \`.task/\` if missing). Structure:
   - **Goal** and **Non-goals**
   - **Steps**: numbered, each one small and independently committable. Each step has: what changes (files), the test that proves it, and status \`[ ]\`.
   - **Deploy** (only if relevant): how to ship it once all steps are done.
   - **Open questions**
3. Show me the plan summary and revise it with me until I confirm. Update the file after every change.
4. When I confirm, stop. Tell me to run \`/implement .task/<name>.md\`.`;

const implement = (file: string) => `Implement the confirmed plan in ${file}. You are the orchestrator.

0. Read the plan. If any step is not confirmed or the plan is unclear, stop and ask.
1. Branch: run \`git branch --show-current\`. If it is \`main\`, ASK me whether to create a new branch (propose a name prefixed \`feat/*\`, \`bug/*\`, or a similar type prefix) or commit on \`main\`. Wait for my answer. Do not start any step before it.
2. For each unchecked step, in order:
   a. Launch ONE subagent (fresh context) with: the step text, the plan's goal, the files to touch, and these rules: smallest change that completes the step, write or update the test, run the tests, do not commit, report changed files and test output.
   b. Review the subagent's diff yourself (\`git diff\`). Check: does it match the step, is it minimal, do the tests really run and pass. If not, send the subagent specific fixes or fix it yourself, then re-check.
   c. Run the test suite. If it fails, do not commit.
   d. Mark the step \`[x]\` in the \`.task\` file, then commit (one commit per step, message in Conventional Commits style, \`type(scope): summary\`, e.g. \`feat(auth): add token refresh\`) including the plan update.
   e. Tell me in one line what was committed.
3. After the last step, if the plan has a **Deploy** section, ask me before deploying anything. Deploy is outward-facing; do not run it without my explicit yes.
4. Finish with: steps done, commits (\`git log --oneline\`), test result, and anything skipped.`;

export default function (pi: ExtensionAPI) {
	pi.registerCommand("review", {
		description: "Independent subagent reviews the current code changes",
		getArgumentCompletions: () => null,
		handler: async (args) => pi.sendUserMessage(review(args.trim())),
	});

	pi.registerCommand("feature", {
		description: "Plan a new feature in .task/<name>.md (no code yet)",
		getArgumentCompletions: () => null,
		handler: async (args) => pi.sendUserMessage(feature(args.trim())),
	});

	pi.registerCommand("implement", {
		description: "Implement a confirmed .task plan step by step, subagent per step, commit per step",
		getArgumentCompletions: taskFiles,
		handler: async (args) => pi.sendUserMessage(implement(args.trim())),
	});
}
