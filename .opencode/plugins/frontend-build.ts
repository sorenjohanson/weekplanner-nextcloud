// Mirror of the PostToolUse `pnpm build` hook in `.claude/settings.json` so
// OpenCode behaves the same way as Claude Code: whenever a file under `src/`
// with a frontend extension is edited or written, run a production build so
// regressions surface immediately instead of at release time.
//
// Kept narrow on purpose:
//   - Only `edit` / `write` / `multiedit` tool calls.
//   - Only paths matching `**/src/**/*.{vue,ts,tsx,js,jsx,mjs,cjs,css,scss}`.
//   - Failures are logged but do not abort the agent loop; the build output
//     (success or failure) is surfaced through stdout/stderr.

import { spawn } from "node:child_process"

const FRONTEND_PATH = /\/src\/.*\.(vue|ts|tsx|js|jsx|mjs|cjs|css|scss)$/
const EDIT_TOOLS = new Set(["edit", "write", "multiedit"])

type ToolAfterEvent = {
	tool: string
	input?: unknown
}

type PluginContext = {
	location: { directory: string }
	tool: {
		hook: (
			name: "execute.after",
			callback: (event: ToolAfterEvent) => Promise<void> | void,
		) => Promise<unknown>
	}
}

async function runBuild(directory: string): Promise<void> {
	await new Promise<void>((resolve) => {
		const child = spawn("pnpm", ["build"], {
			cwd: directory,
			stdio: "inherit",
		})
		child.once("error", (error) => {
			process.stderr.write(`frontend-build: failed to start pnpm build: ${error.message}\n`)
			resolve()
		})
		child.once("close", () => resolve())
	})
}

export default {
	id: "frontend-build",
	async setup(ctx: PluginContext) {
		await ctx.tool.hook("execute.after", async (event) => {
			if (!EDIT_TOOLS.has(event.tool)) return
			const args = (event.input ?? {}) as {
				filePath?: string
				file_path?: string
			}
			const path = args.filePath ?? args.file_path ?? ""
			if (!FRONTEND_PATH.test(path)) return

			await runBuild(ctx.location.directory)
		})
	},
}
