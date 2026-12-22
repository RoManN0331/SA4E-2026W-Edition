import type { OutputChannel, PluginFactory } from "@/core/types";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";


export default ((params) => {
    const directory = String(params.directory ?? './data/output');

    return {
        async open() {
            await mkdir(directory, { recursive: true });
        },
        async send(msg) {
            const file = join(directory, `${msg.id.replace(/[^\w.-]/g, "_")}.json`);
            await Bun.write(file, JSON.stringify(msg, null, 2))
        },
    }
}) satisfies PluginFactory<OutputChannel>;