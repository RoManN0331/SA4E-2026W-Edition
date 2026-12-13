import type { LLMProxy } from "@/core/types";

let prefix = "[mock]";

export default {
    async init(params: Record<string, unknown>) {
        prefix = String(params.prefix ?? prefix);
    },
    async execute(prompt: string) {
        // Return the text from the <text>...</text> block
        const start = prompt.lastIndexOf("<text>");
        const end = prompt.lastIndexOf("</text>");
        const text = prompt.slice(start + "<text>".length, end).trim();
        return `${prefix} ${text}`;
    },
} satisfies LLMProxy;