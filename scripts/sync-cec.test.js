const test = require('node:test');
const assert = require('node:assert/strict');

const { computeProgression, parseCECTimeline } = require('./sync-cec');

test('computeProgression : calcule un pourcentage exact cohérent avec actuelle/total', () => {
  assert.deepEqual(computeProgression(4, 10), { actuelle: 4, total: 10, pourcentage: 40 });
  assert.deepEqual(computeProgression(5, 10), { actuelle: 5, total: 10, pourcentage: 50 });
  assert.deepEqual(computeProgression(4, 5), { actuelle: 4, total: 5, pourcentage: 80 });
  // Plafonne si actuelle dépasse total
  assert.deepEqual(computeProgression(12, 10), { actuelle: 10, total: 10, pourcentage: 100 });
  // Valeurs de repli sûres si entrées invalides
  assert.deepEqual(computeProgression(null, 0), { actuelle: 4, total: 10, pourcentage: 40 });
});

test('parseCECTimeline : extrait les étapes et normalise les URLs relatives de cec.org', () => {
  const sampleHtml = `
    <div class="progress">4 sur 10 étapes terminées</div>
    <div class="timeline-item">
      <div class="timeline-date"> 17 août 2026 </div>
      <h3 class="timeline__step"> Détermination art. 24.27(2) et (3) </h3>
      <div class="timeline-docs">
        <a href="/wp-content/uploads/26-3-det_fr.pdf">Détermination</a> - Lettre du Secrétariat
      </div>
    </div>
  `;
  const parsed = parseCECTimeline(sampleHtml);
  assert.equal(parsed.stepsDone, 4);
  assert.equal(parsed.stepsTotal, 10);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].date, '17 août 2026');
  assert.equal(parsed.items[0].documents[0].url, 'https://www.cec.org/wp-content/uploads/26-3-det_fr.pdf');
});
