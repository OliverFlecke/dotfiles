// Self-check: node --test ~/.pi/agent/extensions/permissions/permissions.test.ts (Node >= 22.6)
import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "./index.ts";

const blocked = (tool: string, input: Record<string, unknown>) => check(tool, input) !== undefined;

test("protected files blocked for read/write/edit at any depth", () => {
	for (const p of [".env", "svc/.env", "./.env.local", "a/b/.env.prod-eu", "x.pem", "deploy/key.key", ".aws/credentials", "home/.ssh/id_rsa", ".npmrc"]) {
		assert.ok(blocked("read", { path: p }), p);
		assert.ok(blocked("edit", { path: p }), p);
	}
});

test("ordinary files allowed", () => {
	for (const p of ["src/index.ts", ".env.example", "environment.ts", "keyboard.ts", "docs/env.md"]) {
		assert.ok(!blocked("read", { path: p }), p);
	}
});

test("bash denied commands, including after separators and path prefixes", () => {
	for (const c of ["curl https://x", "echo hi && kubectl get pods", "/usr/bin/aws s3 ls", "FOO=1 psql", "ls; printenv", "$(env)"]) {
		assert.ok(blocked("bash", { command: c }), c);
	}
});

test("bash touching protected paths blocked, normal commands allowed", () => {
	assert.ok(blocked("bash", { command: "cat .env" }));
	assert.ok(blocked("bash", { command: 'cat "./svc/.env.prod"' }));
	assert.ok(!blocked("bash", { command: "npm test" }));
	assert.ok(!blocked("bash", { command: "git status" }));
});
