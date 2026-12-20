# Translation Experiment

During this experiment of the translation service, 7 English input texts convering different linguistic categories were run through the 3-stage pipeline (`en` --> `ru` --> `ja` --> `en`) using a locally hosted `gemma3:4b` LLM.

## Setup

With the pipeline running (see [Validation](../docs/validation.md)), execute the runner script from the project root `lost-in-translation`:

```bash
bun experiments/run.ts
```

The script assigns each defined message a random UUIDv7, drops it into `data/input`, waits for the round-tripped file in `data/output` and writes the resulting input and output messages in `results.json`.

## Results

| Category | Input (`en`) | Output (`en`) |
|---|---|---|
| **Factual** | In 1969, Apollo 11 landed the first humans on the Moon. | In 1969, the Apollo 11 landed humans on the moon for the first time. |
| **Technical** | Public-key encryption lets anyone encrypt a message with the recipient's public key, while only the matching private key can decrypt it. | Public key cryptography means that messages can be encrypted using the recipient's public key, and only the corresponding private key can decrypt those encrypted messages. |
| **Idiom** | The early bird  catches the worm. | Early rising is worth three mon. |
| **Metaphor** | All the world's a stage, and all the men and women merely players. | Life is a theater, and people are the actors. |
| **Ambiguous** | I saw the man on the mountain with a telescope. | I looked at a man with a telescope in the mountains. |
| **Cultural** | She called shotgun before anyone else grabbed their bags, so I got stuck in the back seat for the whole road trip. | She waited in the back seat, with a luggage carrier, as she got into the driver's seat, since no one had brought any luggage yet, from the window seat far back. |
| **Humorous** | The ships hung in the sky in much the same way that bricks don't | The ships were stacked in the air like building blocks. |


## Observations

**Has the origninal meaning been preserved?**
Direct, factual and technical statements preseved meaning almost whithout much changes. Metaphors, idioms have kept their general idea. Cultural and humourous statements hovever lost their original thought entirely.

**Which linguistic characters have changed?**
Sentence structure and wording almost always shifted across the hops. Language seems to be strictly reduced to much simpler sentences than in their original form. Most strongly observed with the metaphorical message.

**Have idiomatic expressions or cultural messages been lost?**
Both culturally specific expressions broke down. `"The early bird catches the worm"` was transformed into `"Early rising is worth three mon"` which is likely a direct translation from the japanese proverb. American slang (`"called shotgun"`) disappeared entirely from the output for the cultural message.

**Have new interpretations or ambiguities been introduced?**
`"I saw the man on the mountain with a telescope"` was transformed into `"I looked at the man with a telescope in the mountain"` seemingly shifting the phrase toward the man holding the telescope rather than the observed person.
The cultural sentence produced a contradiction during one of the hops: `waited in the back seat ... as she got into the driver's seat`.

**Can you identify particularly interesting or unexpected transformations?**
- The humorous statement was transformed into an ordinary proverb. 
- Translating the cultural statement failed completely.
