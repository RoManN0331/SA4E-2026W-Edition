import { includes, output, z } from "zod";
import { DEFAULT_TEMPLATE } from "@/core/prompt";
import type { AppConfig } from "@/core/types";

const component = z.object({
    component: z.string().min(1),
    parameters: z.record(z.string(), z.unknown()).default({}),
});

const promptTemplate = z.string()
    .refine(t => 
        ["{text}", "{source}", "{target}"].every(s => t.includes(s)),
        "promptTemplate must contain {text}, {source} and {target}"
    )
    .default(DEFAULT_TEMPLATE);

const configSchema = z.object({
    service: z.object({
        name: z.string().optional().default("translator"),
        targetLanguage: z.string().min(1),
        promptTemplate: promptTemplate,
    }),
    pluginDir: z.string().optional(),
    input: component,
    output: component,
    llm: component,
    logging: z.object({
        level: z.enum(["info", "debug", "error"]).default("info"),
        outDir: z.string().optional(),
    }).default({ level: "info" })
    
}) satisfies z.ZodType<AppConfig>


export async function loadConfig(configFile: string | undefined = process.env.CONFIG_FROM) {
    if (!configFile) throw new Error("Missing config path CONFIG_FROM");
    const config = configSchema.parse(Bun.YAML.parse(await Bun.file(configFile).text()));
    return config;
}