import { join } from "node:path";

type MessageCategory = "factual" | "idiom" | "metaphor" | "ambiguous" | "technical" | "cultural" | "humorous";

const DATA_DIR = "./data"
const TIMEOUT_MS = 5 * 60000;

const LANG = "en";
const MESSAGES: { category: MessageCategory, msg: string }[] = [
    { category: "factual", msg: "In 1969, Apollo 11 landed the first humans on the Moon." },
    { category: "idiom", msg: "The early bird  catches the worm." },
    { category: "metaphor", msg: "All the world's a stage, and all the men and women merely players." },
    { category: "ambiguous", msg: "I saw the man on the mountain with a telescope." },
    { category: "technical", msg: "Public-key encryption lets anyone encrypt a message with the recipient's public key, while only the matching private key can decrypt it." },
    { category: "cultural", msg: "She called shotgun before anyone else grabbed their bags, so I got stuck in the back seat for the whole road trip." },
    { category: "humorous", msg: "The ships hung in the sky in much the same way that bricks don't" },
];


const inputs = [];
const outputs = [];
const inputDir = join(DATA_DIR, "input");
const outputDir = join(DATA_DIR, "output");
const logDir = join(DATA_DIR, "logs");
const cwd = import.meta.dir;

try {

    for (const message of MESSAGES) {
        const id = Bun.randomUUIDv7();
        const msg = {
            id,
            language: LANG,
            text: message.msg
        };
        inputs.push({id, ...message, category: message.category});

        const file = join(inputDir, `${msg.id}.json`);
        await Bun.write(file, JSON.stringify(msg))
    }

    const pending = new Set(inputs.map(i => i.id));
    const start = Date.now();

    // collect arriving messages in output
    while (pending.size > 0 && Date.now() - start < TIMEOUT_MS) {
        for (const i of inputs) {
            const file = Bun.file(join(outputDir, `${i.id}.json`));
            if (pending.has(i.id) && await file.exists()) {
                outputs.push({ ...i, output: await file.json() });
                pending.delete(i.id);
            }
        }
        await Bun.sleep(1_000);
    }

    // Write inputs and outputs files
    await Bun.write(join(cwd, "inputs.json"), JSON.stringify([...inputs]));
    await Bun.write(join(cwd, "outputs.json"), JSON.stringify(outputs, null, 2));


} catch (err) {
    console.log("Error while running experiment", err);
    process.exit(0);
}
