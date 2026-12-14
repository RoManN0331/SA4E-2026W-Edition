import type { LLMProxy, PluginFactory } from "@/core/types";

export default ((params) => {
    const prefix = String(params.prefix ?? "[mock]");
    
    return {
        async execute(prompt: string) {
            // Return the text from the <text>...</text> block
            const start = prompt.lastIndexOf("<text>");
            const end = prompt.lastIndexOf("</text>");
            const text = start !== -1 && end > start 
                ? prompt.slice(start + "<text>".length, end).trim()
                : prompt;
            return `${prefix} ${text}`;
        },
    }
}) satisfies PluginFactory<LLMProxy>;