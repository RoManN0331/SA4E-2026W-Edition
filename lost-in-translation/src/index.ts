import { logger, streams } from "@/composition/logger";
import { TranslationService } from "@/core/translation-service";
import { loadConfig } from "@/composition/config";
import  { loadFromConfig } from "./composition/loader";
import { join } from "node:path";
import pino from "pino";


try {
    const config = await loadConfig();
    
    logger.level = config.logging.level;
    logger.setBindings({ service: config.service.name });
    if (config.logging.outDir) {
        const logFile = `${new Date().toISOString()}_${config.service.name}.log`;
        streams.add({
            level: "debug",
            stream: pino.destination({ dest: join(config.logging.outDir, logFile), mkdir: true, sync: true })
        });
    }

    logger.debug({ config }, "config loaded");

    const { input, output, llm } = await loadFromConfig(config);
    const translate = new TranslationService(
        input,
        output,
        llm,
        config.service,
    );

    await translate.start();
    logger.info("Lost-In-Translation now running");

    const shutdown = async () => {
        await translate.stop();
        process.exit(0);
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
} catch (err) {
    logger.error({ err }, "startup failed"); 
    process.exit(1);
}



