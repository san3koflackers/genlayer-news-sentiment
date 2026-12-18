# genlayer-news-sentiment

Live app: https://san3koflackers.github.io/genlayer-news-sentiment/ (frontend in `frontend/`, Pages build in `docs/`)

Topic sentiment tracker Intelligent Contract for GenLayer Bradbury Testnet (chain 4221).

Instead of storing only the latest classification, this contract tracks topics
over time with a queued-source pipeline and full per-source history:

1. `create_topic(name)` — registers a topic (`ACTIVE`), creator recorded.
2. `add_source(topic_id, url)` — anyone queues up to 50 source articles;
   deterministic duplicate-URL guard; contributor recorded per source.
3. `process_next_source(topic_id)` — fetches the next queued source and
   classifies sentiment toward the topic (POSITIVE / NEGATIVE / NEUTRAL plus
   WEAK/STRONG) with an LLM under the equivalence principle; the result is
   stored on that source record and folded into the topic aggregate
   (pos/neg/neu counts and a running score).
4. `set_topic_paused(topic_id, paused)` — creator/owner lifecycle control;
   owner `set_paused` circuit breaker.

Views: `get_topic` (aggregate), `get_source` (per-source history),
`get_trend` (LEANING_POSITIVE / LEANING_NEGATIVE / BALANCED / NO_DATA),
`get_stats`, `get_owner`.

Deployed on GenLayer Bradbury Testnet (chain 4221):
- Contract v2: 0x27592FFBd2eF3E24356E4B6C2c5Ab750151F58b6
- Deployment tx: 0x65d8a6b3999bb5072ff5420b19996ba8063b4b1d4af8faad16b1a85a038e0763
- Live test: create_topic 0x6eb69ff24081ecf448b528e66fce80bebf043116be7763e35cf0dcbe8f3c1316,
  add_source 0x7ab828591182b80d0767959f4cf54327671a92c6f6c0ceef63779b723d4503e9,
  process_next_source 0x51b910458b8b833039a23b473a97d494c3531fbcf21019a410e83f63fbf6b216
  (all ACCEPTED / MAJORITY_AGREE)

v3 (explicit storage import fix, logic unchanged):
- Contract v3: 0xcC15eb0F95a7de402837A2B4442fA57Cfe91AF07
- Deployment tx: 0x0c208ebc831210dc8c6512e75763fed64b31359768f74938e14165765f733866
- Live test: create_topic 0xebb8e86ff60c94e538bbd75ca4072627ae5ce813d5208a61f3a0f7ea0e8d3183,
  add_source 0x8e3100149266cb8c16f4ec5222fa34bb75367e138026ebbc3ce4fafe94040859
  (ACCEPTED / MAJORITY_AGREE); process_next_source 0x078e6f546b2c6545f41cc54579a240ed6d96929aa59f6bdd6859a8ddcac13147
  process_next_source retry 0x555f0041a1ccfa1de7cca88ec93d8dc73f096f8713d69982ec893fec50cf3379
  (ACCEPTED / MAJORITY_AGREE; first attempt hit LEADER_TIMEOUT)
