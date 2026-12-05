function parse(text) {
  var rows = [], bad = 0;
  String(text || '').split(/\r?\n/).forEach(function (l, i) { if (!l.trim()) return; var p = l.split(',').map(function (x) { return x.trim(); }), a = Number(p[3]), b = Number(p[4]); if (i === 0 && isNaN(a)) return; if (!p[0] || !p[2] || isNaN(a) || isNaN(b)) { bad++; return; } rows.push({ run: p[0], step: p[1], model: p[2], inTok: a, outTok: b, retries: Number(p[5]) || 0 }); });
  return { rows: rows, bad: bad };
}
function stepCost(r, prices) { var pr = prices[r.model]; if (!pr) return null; return r.inTok / 1e6 * pr.in + r.outTok / 1e6 * pr.out; }
function runs(rows, prices) {
  var m = {}, unknown = {};
  rows.forEach(function (r) { var c = stepCost(r, prices); if (c == null) { unknown[r.model] = true; c = 0; } var x = m[r.run] = m[r.run] || { run: r.run, steps: 0, cost: 0, retries: 0, tokens: 0, models: {} }; x.steps++; x.cost += c; x.retries += r.retries; x.tokens += r.inTok + r.outTok; x.models[r.model] = (x.models[r.model] || 0) + c; });
  return { runs: Object.keys(m).map(function (k) { return m[k]; }), unknownModels: Object.keys(unknown) };
}
function flags(x, s) {
  var f = [];
  if (x.cost > s.budgetPerRun) f.push({ sev: 'high', msg: 'cost ' + x.cost.toFixed(3) + ' is over the budget of ' + s.budgetPerRun });
  if (x.steps > (s.maxSteps || 25)) f.push({ sev: 'high', msg: x.steps + ' steps, which looks like a loop (limit ' + (s.maxSteps || 25) + ')' });
  if (x.retries >= 3) f.push({ sev: 'medium', msg: x.retries + ' retries in one run' });
  return f;
}
function analyse(rows, s) {
  var r = runs(rows, s.prices), total = r.runs.reduce(function (a, x) { return a + x.cost; }, 0), avg = r.runs.length ? total / r.runs.length : 0;
  var byModel = {}; r.runs.forEach(function (x) { Object.keys(x.models).forEach(function (k) { byModel[k] = (byModel[k] || 0) + x.models[k]; }); });
  return { runs: r.runs.map(function (x) { return { run: x.run, steps: x.steps, cost: x.cost, retries: x.retries, flags: flags(x, s) }; }).sort(function (a, b) { return b.cost - a.cost; }), total: total, avg: avg, monthly: avg * (s.runsPerDay || 0) * 30, byModel: byModel, unknownModels: r.unknownModels };
}
function run(inputs) {
  var d = parse(inputs[0]), s; try { s = JSON.parse(inputs[1]); } catch (e) { return { error: 'Settings must be valid JSON: ' + e.message }; }
  if (!d.rows.length) return { error: 'Use: run, step, model, input_tokens, output_tokens, retries' };
  if (!s || !s.prices || typeof s.budgetPerRun !== 'number') return { error: 'Settings need "budgetPerRun" and "prices".' };
  var a = analyse(d.rows, s), flagged = a.runs.filter(function (x) { return x.flags.length; });
  var top = a.runs[0], share = a.total ? Math.round(top.cost / a.total * 100) : 0;
  return {
    stats: [['runs', a.runs.length], ['flagged', flagged.length], ['total cost', a.total.toFixed(2)], ['projected per month', Math.round(a.monthly).toLocaleString('en-US')]],
    table: { head: ['Run', 'Steps', 'Cost', 'Retries', 'Flags'], rows: a.runs.map(function (x) { return [x.run, x.steps, x.cost.toFixed(4), x.retries, x.flags.length ? x.flags.map(function (f) { return f.sev; }).join(', ') : '-']; }) },
    items: flagged.map(function (x) { return { sev: x.flags.some(function (f) { return f.sev === 'high'; }) ? 'high' : 'medium', title: 'Run ' + x.run, text: x.flags.map(function (f) { return f.msg; }).join('; ') + '.' }; }).concat([{ sev: 'low', title: 'Biggest spender: ' + top.run, text: share + '% of all spend. Spend by model: ' + Object.keys(a.byModel).map(function (k) { return k + ' ' + a.byModel[k].toFixed(3); }).join(', ') + '.' }]).concat(a.unknownModels.length ? [{ sev: 'medium', title: 'No price for: ' + a.unknownModels.join(', '), text: 'Those steps were counted as free. Add them to the price table.' }] : [])
  };
}
function sampleLog() {
  var rows = ['run,step,model,input_tokens,output_tokens,retries', 'r1,1,large,2000,500,0', 'r1,2,large,3000,800,0', 'r2,1,small,1000,200,0'], i;
  for (i = 1; i <= 30; i++) rows.push('r3,' + i + ',large,4000,600,' + (i % 6 === 0 ? 1 : 0));
  rows.push('r4,1,large,2000,500,0', 'r4,2,large,2000,500,3', 'r4,3,large,2000,500,0', 'r4,4,large,2000,500,0');
  return rows.join('\n');
}
var SAMPLE_INPUTS = [sampleLog(), JSON.stringify({ budgetPerRun: 0.25, runsPerDay: 1000, maxSteps: 25, prices: { small: { in: 0.25, out: 1.25 }, large: { in: 3, out: 15 } } }, null, 1)];
