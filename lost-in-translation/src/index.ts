import { TranslationService } from "@/core/translation-service";
import { loadConfig } from "@/composition/config";
import  { loadFromConfig } from "./composition/loader";

try {
    const config = await loadConfig();
    const { input, output, llm } = await loadFromConfig(config);

    const translate = new TranslationService(
        input,
        output,
        llm,
        config.service
    )

    await translate.start();
    console.log("Lost-In-Translation now running");

    const shutdown = async () => {
        await translate.stop();
        process.exit(0);
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
} catch (err) {
    console.error(`Startup failed: ${(err as Error).message}`);
    process.exit(1);
}



