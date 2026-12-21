import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "uoft-campus-walk",
		compatibilityDate: "2026-12-21",
		workersDev: true,
		previewUrls: false,
		entrypoint,
		exports: {
			CampusRoom: exports.durableObject({ storage: "sqlite" }),
		},
		observability: {
			enabled: true,
			logs: { enabled: true, invocationLogs: false },
			traces: { enabled: true, headSamplingRate: 0.005 },
			issues: { enabled: true },
		},
		env: {
			CONNECTIONS: bindings.rateLimit({
				namespace: "1127024932",
				simple: { limit: 60, period: 60 },
			}),
		},
	},
});
