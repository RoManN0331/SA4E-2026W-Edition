import type { InputChannel, PluginFactory } from "@/core/types";
import { mkdir, readdir, rename } from "node:fs/promises";
import { join } from "node:path";


export default ((params) => {
    const directory = String(params.directory ?? "./data/input");

    let closed = false;
    const mv = (file: string, dest: "done" | "failed") => rename(join(directory, file), join(directory, dest, file))

    return {
        async open() {
            await mkdir(join(directory, "done"), { recursive: true});
            await mkdir(join(directory, "failed"), { recursive: true});
        },
        async receive() {
            while (!closed) {
                const file = (await readdir(directory)).filter(f => f.endsWith(".json"))[0];
                if (file) {
                    return {
                        payload: await Bun.file(join(directory, file)).text(),
                        onSuccess: () => mv(file, "done"),
                        async onError(error) {
                            console.log(`Could not process message ${file}`);
                            await mv(file, "failed");
                        },
                    }
                }
                await Bun.sleep(1000);
            }
            return null;
        },
        async close() { closed = true; },
    }
}) satisfies PluginFactory<InputChannel>