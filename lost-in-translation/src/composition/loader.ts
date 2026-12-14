import type { InputChannel, LLMProxy, OutputChannel, AppConfig, ComponentSpec, Plugin, PluginFactory, Lifecycle } from "@/core/types";
import { parse, resolve } from "node:path";
import { readdir } from "node:fs/promises";

const pluginFactories = new Map<string, PluginFactory<Plugin>>();

// Basic plugin loading. Load based on file name. Map of plugins
export async function loadFromConfig(config: AppConfig) {

    for (const file of await readdir(config.pluginDir, { withFileTypes: true })) {
        // Load plugin
        try {
            if (file.isDirectory()) continue;
            const pluginName = parse(file.name).name

            const factory = (await import(resolve(config.pluginDir, file.name))).default;
            // Validate Plugin import
            if (typeof factory !== "function") {
                console.warn(`Skipping ${file.name}: Failed plugin validation`);
                continue;
            }
            pluginFactories.set(pluginName, factory);
        } catch (err) {
            console.error(`Error while loading ${file.name}; ${(err as Error).message}`);
        }
    }
    
    return {
        input:  setPlugin<InputChannel>(config.input, isInputChannel),
        output: setPlugin<OutputChannel>(config.output, isOutputChannel),
        llm:    setPlugin<LLMProxy>(config.llm, isLLMProxy)
    }
}

function setPlugin<T extends Plugin>(
    spec: ComponentSpec, 
    isValid: (p: unknown) => p is T
): T {
    const factory = pluginFactories.get(spec.component);
    if (!factory) throw new Error(`Unknown component ${spec.component}`);
    const instance = factory(spec.parameters);
    if (!isValid(instance)) {
        throw new Error(`${spec.component} does not implement the correct interface`);
    }
    return instance as T
}

const isLifecycle = (plugin: unknown): plugin is Record<string, unknown> => {
    if (typeof plugin !== "object" || plugin === null) return false;
    const p = plugin as Record<string, unknown>;
    return (p.open === undefined || typeof p.open === "function")
        && (p.close === undefined || typeof p.close === "function");
}

const isInputChannel  = (p: unknown): p is InputChannel  => isLifecycle(p) && typeof p.receive === "function";
const isOutputChannel = (p: unknown): p is OutputChannel => isLifecycle(p) && typeof p.send    === "function";
const isLLMProxy      = (p: unknown): p is LLMProxy      => isLifecycle(p) && typeof p.execute === "function";
