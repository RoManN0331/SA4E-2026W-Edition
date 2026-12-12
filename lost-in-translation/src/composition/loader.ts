import type { InputChannel, LLMProxy, OutputChannel, AppConfig, ComponentSpec, Plugin } from "@/core/types";
import { parse, resolve } from "node:path";
import { readdir } from "node:fs/promises";

const plugins = new Map<string, Plugin>();

// Basic plugin loading. Load based on file name. Map of plugins
export async function loadFromConfig(config: AppConfig) {

    for (const file of await readdir(config.pluginDir, { withFileTypes: true })) {
        // Load plugin
        try {
            if (file.isDirectory()) continue;
            const pluginName = parse(file.name).name

            const plugin = (await import(resolve(config.pluginDir, file.name))).default as Plugin;
            if (!validatePlugin(plugin)) {
                console.warn(`Skipping ${file.name}: Failed plugin validation`);
                continue;
            }
            plugins.set(pluginName, plugin);
        } catch (err) {
            console.error(`Error while loading ${file.name}`);
        }
    }
    
    return {
        input:  await setPlugin<InputChannel>(config.input),
        output: await setPlugin<OutputChannel>(config.output),
        llm:    await setPlugin<LLMProxy>(config.llm)
    }
}


async function setPlugin<T extends Plugin>(spec: ComponentSpec): Promise<T> {
    const plugin = plugins.get(spec.component);
    if (!plugin) throw new Error(`Unknown plugin ${spec.component}`);
    await plugin.init(spec.parameters);
    return plugin as T;
}

function validatePlugin(plugin: unknown) {
    if (typeof plugin !== "object" || plugin === null) return false;
    const p = plugin as Record<string, unknown>;
    return (p.open === undefined || typeof p.open === "function")
        && (p.close === undefined || typeof p.close === "function");
}