// Mirror of the agent-tool guardrails in .claude/settings.json so OpenCode
// behaves the same way as Claude Code.
//
//   - Block npm / yarn (use pnpm).
//   - Block `git push --force` / `git push -f`.
//
// Static gates (commit message format, debug statements, version sync,
// version bump) are NOT enforced here — they live in `.pre-commit-config.yaml`
// and `.github/workflows/check-version-*.yml` so every code path
// (the user, any agent, CI) gets the same enforcement.

const NPM_YARN = /^\s*(npm|yarn)\s/
const FORCE_PUSH = /git\s+push\b.*?(--force\b|-f\b)/

type ToolBeforeEvent = {
	tool: string
	input?: unknown
}

type PluginContext = {
	tool: {
		hook: (
			name: "execute.before",
			callback: (event: ToolBeforeEvent) => Promise<void> | void,
		) => Promise<unknown>
	}
}

export default {
	id: "guardrails",
	async setup(ctx: PluginContext) {
		await ctx.tool.hook("execute.before", async (event) => {
			if (event.tool !== "bash") return
			const cmd: string = (event.input as { command?: string })?.command ?? ""
			if (!cmd) return

			if (NPM_YARN.test(cmd)) {
				throw new Error("Use pnpm instead of npm/yarn.")
			}
			if (FORCE_PUSH.test(cmd)) {
				throw new Error(
					"Force pushing is not allowed. This is a public repository — " +
						"rewriting shared history breaks contributors who have already pulled.",
				)
			}
		})
	},
}
