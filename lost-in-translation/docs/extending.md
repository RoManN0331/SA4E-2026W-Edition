# Extending

Extending the core application with new plugins is straightforward. The `lost-in-translation` service discovers and loads 
plugins dynamically from the configured `pluginDir`, so new components can be added without modifying or recompiling the core application.

## Plugin contract

Every plugin is a module with a default export function `(params) => instance` matching `PluginFactory<T>`.
The loader calls this factory on startup passing down a map with `parameters` from the config file.

> Note: Existing plugins only import types from `src/core/types.ts` in order to stay decoupled from the core logic. When adding new plugins only importing types is considered best practice.

| Interface | Required method |
|---|---|
| `InputChannel`  | `receive()` |
| `OutputChannel` | `send(message)` |
| `LLMProxy`      | `execute(prompt)` |

Optional `open()` and `close()` hooks from the `Lifecycle` type are implemented for each Interface.
The plugin name is derived from its filename without file extension or the directory name. Duplicate names are skipped.

```ts
import type { LLMProxy, PluginFactory } from "@/core/types";

export default ((params) => {
  // Plugin specific parameters should be consumed here 
  const prefix = String(params.prefix ?? "[mock]");
  
  // Return object implementing the specific plugin functions
  return {
    async execute(prompt: string) {
      return `${prefix} ${prompt}`;
    },
    // Optional Lifecycle functions
    async open(){},
    async close(){},

  };
}) satisfies PluginFactory<LLMProxy>;
```

## Adding a component

1. Place a single file (`MyPlugin.ts`) or directory (`MyPlugin/index.ts`) fulfilling the plugin contract into `external-plugins/`.
2. Bundle the plugin into `dist/plugins/` using the following command:
```bash
bun run build:plugin external-plugins/MyPlugin.ts
```
   For a directory with its own packages, run `bun install --cwd external-plugins/MyPlugin` first.
3. Point `pluginDir` to the external plugin directory and select the component by name in the config:
```yaml
pluginDir: ./dist/plugins/  # if using docker, change to match the internal mount dir

llm:                        # llm, input or output
  component: MyPlugin
  parameters:               # custom parameters
    prefix: "[custom]"
```
4. Restart the service (no rebuild required for this step)


## Validation: MockLLMProxy (Task 6)

To show that the provided build and deploying sequence is working as intended and external plugins are strictly separated
from internal ones, this section demonstrates the plugin extension process using the MockLLMProxy as an example. 

`external-plugins/MockLLMProxy.ts` returns `prefix {text}` deterministically and is not included in the Docker image.

```bash
# 1. Build the plugin
bun run build:plugin external-plugins/MockLLMProxy.ts

# 2. Confirm it does not exist in the image
docker run --rm --entrypoint ls lost-in-translation /app/plugins

# 3. Start with config/mock.yaml (does not rebuild)
CONFIG_FROM=/app/config/mock.yaml docker compose up --force-recreate
```

The `ls` output only lists the five built-in plugins (`FileInputChannel.ts`, `FileOutputChannel.ts`, `HTTPInputChannel.ts`, `HTTPOutputChannel.ts`, `LLMProxy.ts`).

Drop a JSON message into `data/input/` and verify the output written to `data/output/<id>.json`:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "language": "ru",
  "text": "[mock] The early bird catches the worm."
}
```


---

| | |
|:---|---:|
| <-- [Components](components.md) | [Validation](validation.md) --> |

