import type { LLMProxy } from "@/core/types";

let baseUrl = "http://localhost:11434/v1";
let model = "";
let temperature = 0;
let timeoutMs = 60000;

export default {
    async init(params: Record<string, unknown>) {
        baseUrl = String(params.baseUrl ?? baseUrl);
        model = String(params.model ?? model);
        temperature = Number(params.temperature ?? temperature);
        timeoutMs = Number(params.timeoutMs ?? timeoutMs);
    },
    async open() {},
    async execute(prompt: string) {
        // TODO
        return null;
    },
    async close() {},
} satisfies LLMProxy;
