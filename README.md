# agentbudget

AgentBudget - catch runaway AI agent runs and cost

Paste an agent run log (steps with model, tokens, tool calls, retries) and your price table. AgentBudget costs every run, flags loops, retry storms and budget breaches, and projects the monthly bill.

Autonomous agents fail expensively: a loop that never ends, a tool that keeps retrying, a large model used for a trivial step. AgentBudget reads a step-level run log, prices each run from your per-million-token rates, and flags runs over budget, runs with too many steps (probable loops) and retry storms. It also shows where the money goes and projects the monthly cost at your run volume. Runs in your browser.

## Run it

Open `index.html` in a browser. No build step, no server, no dependencies.

## Test it

```
node test.js
```
