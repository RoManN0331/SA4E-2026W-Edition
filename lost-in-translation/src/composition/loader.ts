import { logger } from "@/composition/logger";
import type { InputChannel, LLMProxy, OutputChannel, AppConfig, ComponentSpec, Plugin, PluginFactory, Lifecycle } from "@/core/types";
import { parse, resolve } from "node:path";
import { readdir } from "node:fs/promises";
import type { Dirent } from "node:fs";

const INTERNAL_PLUGIN_DIR = resolve(import.meta.dir, "../../plugins");

const pluginFactories = new Map<string, PluginFactory<Plugin>>();

// Basic plugin loading. Load based on file name. Map of plugins
export async function loadFromConfig(config: AppConfig) {
    const dirs = [INTERNAL_PLUGIN_DIR];
    if (config.pluginDir) dirs.push(config.pluginDir);

    for (const dir of dirs) {
        const entries = await readdir(dir, { withFileTypes: true })
            .catch(() => { throw new Error(`Plugin directory not found ${dir}`)});

        for (const entry of entries) {
            const name = pluginName(entry);
            if (!name) continue;
            if (pluginFactories.has(name)) {
                logger.warn({ plugin: name, dir }, "duplicate plugin detected, skipping");
                continue;
            }

            try {
                const factory = (await import(resolve(dir, entry.name))).default;
                // Validate Plugin import
                if (typeof factory !== "function") {
                    logger.warn({ plugin: name }, "default export is not a plugin factory, skipping");
                    continue;
                }
                pluginFactories.set(name, factory);
            } catch (err) {
                logger.error({ plugin: name, err }, "failed to load plugin");
            }
        }
    }

    return {
        input:  setPlugin<InputChannel>(config.input, isInputChannel),
        output: setPlugin<OutputChannel>(config.output, isOutputChannel),
        llm:    setPlugin<LLMProxy>(config.llm, isLLMProxy)
    }
}

function pluginName(entry: Dirent<string>) {
    if (entry.name.startsWith(".")) return null;
    if (entry.isDirectory()) return entry.name;
    const { name, ext } = parse(entry.name);
    return entry.isFile() && new Set([".ts", ".js"]).has(ext) ? name : null;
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

// InterfaceValidation
const isLifecycle = (plugin: unknown): plugin is Record<string, unknown> => {
    if (typeof plugin !== "object" || plugin === null) return false;
    const p = plugin as Record<string, unknown>;
    return (p.open === undefined || typeof p.open === "function")
        && (p.close === undefined || typeof p.close === "function");
}

const isInputChannel  = (p: unknown): p is InputChannel  => isLifecycle(p) && typeof p.receive === "function";
const isOutputChannel = (p: unknown): p is OutputChannel => isLifecycle(p) && typeof p.send    === "function";
const isLLMProxy      = (p: unknown): p is LLMProxy      => isLifecycle(p) && typeof p.execute === "function";
