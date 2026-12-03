import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {parsePortfolio, exportPortfolio, verifyExperimentReceiptBindings} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';

const dir = new URL('../docs/research/frontier-omega-alpha/research-cases/stellar-horizons/', import.meta.url);
const content = name => readFileSync(new URL(name, dir));
const data = name => JSON.parse(content(name));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const edges = {GENESIS:[],PLANETARY:['GENESIS'],CIVILIZATIONAL:['GENESIS','PLANETARY'],ORBITAL:['PLANETARY'],
  INTERPLANETARY:['CIVILIZATIONAL','ORBITAL'],STELLAR:['CIVILIZATIONAL','INTERPLANETARY'],BEYOND:['GENESIS','STELLAR']};

for (const locale of ['en','fr']) {
  test(`the ${locale} research project survives the same checks as a Portfolio Ω file import`, async () => {
    const raw = content(`portfolio.${locale}.json`).toString();
    const portfolio = await verifyExperimentReceiptBindings(parsePortfolio(raw));
    assert.deepEqual(parsePortfolio(exportPortfolio(portfolio)),portfolio);
    assert.equal(portfolio.focusOpportunityId,'GENESIS');
    assert.deepEqual(Object.fromEntries(portfolio.opportunities.map(o => [o.id,o.parentIds])),edges);
    assert.equal(portfolio.opportunities.filter(o => o.status === 'park').length,4);
    assert.deepEqual(portfolio.opportunities.filter(o => o.evidenceKind !== 'hypothesis').map(o => [o.id,o.evidenceKind]),[['GENESIS','local-experiment']]);
    assert.ok(portfolio.opportunities.every(o => o.discovery.acceptance && o.strongestAlternative && o.capturePath && o.discovery.limits));
    assert.equal(portfolio.experiments.length,1);
    assert.equal(portfolio.experiments[0].opportunityId,'PLANETARY');
    assert.deepEqual(portfolio.experiments[0].results,[]);
    assert.equal(portfolio.experiments[0].sourceSnapshot[0].sha256,sha(content('source-measurement.json')));
    const invalid=JSON.parse(raw);
    invalid.opportunities[0].parentIds=['BEYOND'];
    assert.throws(()=>parsePortfolio(JSON.stringify(invalid)),/ANCESTRY_CYCLE/);
    invalid.opportunities[0].parentIds=['ABSENT'];
    assert.throws(()=>parsePortfolio(JSON.stringify(invalid)),/MISSING_REFERENCE/);
  });
}

test('registered byte decision and negative controls remain traceable to the pinned native corpus', () => {
  const plan=data('transfer-protocol.json'), result=data('transfer-result.json'), source=data('source-measurement.json');
  assert.equal(sha(content('source-measurement.json')),plan.source_measurement_sha256);
  assert.equal(sha(content('transfer-protocol.json')),result.protocol_sha256);
  assert.equal(result.archive_sha256,plan.archive_sha256);
  assert.equal(result.verifier_identity.sha256,source.sha256['capacity-final-wheel/cryptogenesis_omega-0.1.0-py3-none-any.whl']);
  const sizes=plan.prefix_lengths;
  assert.deepEqual(sizes,[1,16,64,257]);
  assert.equal(result.selective_native_proof_checks,4*sizes.reduce((a,n)=>a+n,0));
  assert.equal(result.recovered_database_native_proof_checks,257);
  assert.deepEqual(Object.values(result.negative_controls),[true,true,true,true]);
  const bytes=result.selective_transfer_bytes;
  const best=(k,arm)=>Math.min(...['gzip-6','xz-6'].map(codec=>bytes[k][`${arm}-${codec}`]));
  assert.equal(best(1,'batch'),best(1,'separate'));
  assert.equal(result.batch_retained_for_next_test,[16,64].every(k=>100*best(k,'batch')<=(100-plan.peak_credit_percent)*best(k,'separate')));
  assert.equal(content('proofs.sqlite.xz').length,result.complete_index_transfer_bytes['xz-6']);
});
