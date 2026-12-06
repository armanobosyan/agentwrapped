# Agent Wrapped

Your year with AI coding agents, as a story you can share.

`agent-wrapped` reads the local history of your coding agents, adds up the year, and opens a page with animated story slides: tokens burned, the bill at API prices, the year as a heatmap, your hottest day, your hours, your crew, models and projects, what your agents did, how many ran at once, your prompt habits, and your agent persona. Every slide saves as a 1080 × 1920 image for stories, and the summary card also saves as a 1080 × 1350 image for feed posts.

## Run

```sh
npx agent-wrapped
```

It needs Node 22.15 or later. A heavy year (25 GB of logs) takes about 25 seconds.

| Option | What it does |
| --- | --- |
| `--year 2025` | Wrap another year. The default is this year. |
| `--out file.html` | Save the page somewhere else. The default is a temp folder. |
| `--no-open` | Do not open the browser. |
| `--json` | Print the totals as JSON. |

## What it reads

| Agent | Files |
| --- | --- |
| Claude Code | `~/.claude/projects/**/*.jsonl`, `~/.claude/history.jsonl`, `~/.claude/stats-cache.json` |
| Codex | `~/.codex/sessions/**` (`.jsonl` and `.jsonl.zst`), `~/.codex/history.jsonl` |
| pi | `~/.pi/agent/sessions/**/*.jsonl` |
| OpenCode | `~/.local/share/opencode/opencode.db` |

## Privacy

Everything runs on your computer. The page is one HTML file that holds totals only: counts, dates, and model and project names. Prompts and code never go into it. Images are drawn in your browser, and nothing is uploaded. Before you save an image, "Hide project names" replaces the names.

## How the numbers are counted

- Tokens are all tokens the models processed: input, output, cache writes and cache reads. Claude Code's `/stats` counts the same way.
- Cost uses API list prices from `cli/pricing.js`, not what your plan charges.
- Claude Code deletes transcripts after 30 days by default. For older days, the tool uses Claude Code's `/stats` cache: daily totals where the cache has them, and before that the all-time totals spread over active days by message count. Run `/stats` in Claude Code first to bring the cache up to date. To keep a full year next time, set `"cleanupPeriodDays": 365` in `~/.claude/settings.json`.
- The persona is a time of day (when most of your prompts were sent) plus the working style where your numbers stand out most.

## Develop

```sh
npm install
npm run sample      # writes web/dev/sample.json from your own data
npm run dev         # the page with live reload
npm test
npm run build && node cli/index.js
```

Add `?at=4` to the page URL to open on the fifth slide, and `?still` to see finished slides without motion.
