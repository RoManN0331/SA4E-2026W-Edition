# Validation

## Distributed pipeline (Task 7)

The validation pipeline chains three independent Docker container instances in a round trip translation (en --> ru --> ja --> en). All three call
`gemma3:4b` on the host's Ollama server and communicate exclusively through their configured channels:

![Distributed pipeline setup](./assets/lit-pipeline-setup.svg)

| Service | Config | Input | Output | Target |
|---|---|---|---|---|
| `translator-1` | [stage1.yaml](../config/pipeline/stage1.yaml) | `FileInputChannel` (`./data/input`) | `HTTPOutputChannel` (`http://translator-2:3000/messages`) | `ru` |
| `translator-2` | [stage2.yaml](../config/pipeline/stage2.yaml) | `HTTPInputChannel` (`:3000/messages`) | `HTTPOutputChannel` (`http://translator-3:3000/messages`) | `ja` |
| `translator-3` | [stage3.yaml](../config/pipeline/stage3.yaml) | `HTTPInputChannel` (`:3000/messages`) | `FileOutputChannel` (`./data/output`) | `en` |

**Running the pipeline**:
Ensure Ollama is running with `gemma3:4b` pulled and then start all three services from the preconfigured Docker Compose pipeline config from within the 
`lost-in-translation/` project directory:

> Make sure all necessary directories exist (See [Getting Started: Docker](../README.md#docker))

```bash
docker compose -f docker-compose.pipeline.yaml up --build
```

Send a message by dropping a file into data/input/:

```bash
cat << 'EOF' > data/input/sample.json
{
  "id": "01a293cc-f516-7000-9cbb-2e0d024bfc52",
  "language": "en",
  "text": "The early bird catches the worm."
}
EOF
```

After passing through all three stages, the final message is written into `data/output`:

```json
{
  "id": "01a293cc-f516-7000-9cbb-2e0d024bfc52",
  "language": "en",
  "text": "Early rising is worth three mon."
}
```
This setup satisfies the pipeline criteria (AC-17 - AC-20), as it deploys three independent autonomous processes using
a real LLM, file entry and exit with HTTP in between, distinct languages per translation service returning to the original
language (`en`, assuming the first message was sent in English) and preserving the original message `id`.


## Translation experiment (Task 8)

For the translation experiment, 7 English input texts covering different linguistic categories were run through the
[distributed pipeline](#distributed-pipeline-task-7) from Task 7.

- **Model choice**: `gemma3:4b` replaced `qwen2.5:3b`, which got stuck in repetition loops when translating to Japanese, as it presented a difficult task.

See [experiments/README.md](../experiments/README.md) for the detailed experiment setup, including used inputs, resulting outputs and answers on the task's questions.


---

| | |
|:---|---:|
| <-- [Extending](extending.md) | [Experiments](../experiments/README.md) --> |
