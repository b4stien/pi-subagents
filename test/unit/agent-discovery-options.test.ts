import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, it } from "node:test";
import { discoverAgents, discoverAgentsAll } from "../../agents.ts";

const tempDirs: string[] = [];

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (!dir) continue;
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

describe("agent discovery options", () => {
	it("can disable builtin agents for scoped discovery", () => {
		const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-subagents-discovery-options-"));
		tempDirs.push(dir);
		const agentsDir = path.join(dir, ".pi", "agents");
		fs.mkdirSync(agentsDir, { recursive: true });
		fs.writeFileSync(path.join(agentsDir, "custom-worker.md"), `---
name: custom-worker
description: Custom worker
---

Do the work
`, "utf-8");

		const withBuiltins = discoverAgents(dir, "project");
		assert.ok(withBuiltins.agents.some((agent) => agent.source === "builtin"));

		const withoutBuiltins = discoverAgents(dir, "project", { disableBuiltinAgents: true });
		assert.deepEqual(
			withoutBuiltins.agents.map((agent) => ({ name: agent.name, source: agent.source })),
			[{ name: "custom-worker", source: "project" }],
		);
	});

	it("omits builtin agents from full discovery when disabled", () => {
		const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-subagents-discovery-options-"));
		tempDirs.push(dir);
		const agentsDir = path.join(dir, ".pi", "agents");
		fs.mkdirSync(agentsDir, { recursive: true });
		fs.writeFileSync(path.join(agentsDir, "custom-scout.md"), `---
name: custom-scout
description: Custom scout
---

Inspect carefully
`, "utf-8");

		const discovered = discoverAgentsAll(dir, { disableBuiltinAgents: true });
		assert.equal(discovered.builtin.length, 0);
		assert.ok(discovered.project.some((agent) => agent.name === "custom-scout" && agent.source === "project"));
	});
});
