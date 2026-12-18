# NewsSentiment frontend

Vite + genlayer-js frontend for the NewsSentiment Intelligent Contract on GenLayer Bradbury (chain 4221).

- Contract: `0xcC15eb0F95a7de402837A2B4442fA57Cfe91AF07`
- Explorer: https://explorer-bradbury.genlayer.com/address/0xcC15eb0F95a7de402837A2B4442fA57Cfe91AF07
- Reads (`get_stats`, `get_topic`, `get_trend`, `get_source`) work without a wallet.
- Writes (`create_topic`, `add_source`, `process_next_source`, `set_topic_paused`) connect an EVM wallet via `window.ethereum` and switch to Bradbury with `connect('testnetBradbury')`; transaction status is polled to ACCEPTED with explorer links.

```bash
npm install
npm run dev     # local dev
npm run build   # production build into docs/ for GitHub Pages (main /docs)
```

Test GEN only, no real funds.
