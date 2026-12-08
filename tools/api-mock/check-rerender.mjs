// Check that a status screen is rebuilt when the weather or the area answer arrives:
//
//     node tools/api-mock/check-rerender.mjs
//
// A phone opens on the go/no-go screen before either answer is there; without this wiring it keeps saying "waiting".
// Screens with typed input or a shown position (fuel, price, pins, sos) must not be rebuilt. No network, no framework.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { refreshStatusView, STATUS_VIEWS } from '../../frontend/src/ui/refresh.js';

const fail = message => { console.error('FAIL ' + message); process.exit(1); };
const pass = message => console.log('ok   ' + message);
function check(name, fn) { try { fn(); pass(name); } catch (e) { fail(`${name}: ${e.message}`); } }

check('status screens are rebuilt and keep their scroll position', () => {
  for (const name of ['go', 'sea', 'data', 'admin']) {
    const view = { scrollTop: 120 }, shown = [];
    assert.equal(refreshStatusView(name, key => { shown.push(key); view.scrollTop = 0; }, view), true, name);
    assert.deepEqual(shown, [name]);
    assert.equal(view.scrollTop, 120, name + ' lost its scroll position');
  }
});
check('the panel that really scrolls (.wb inside the view, a new element after each rebuild) keeps its position', () => {
  let panel = { scrollTop: 210 };
  const view = { scrollTop: 0, querySelector: selector => (selector === '.wb' ? panel : null) };
  refreshStatusView('go', () => { panel = { scrollTop: 0 }; }, view);
  assert.equal(panel.scrollTop, 210, 'the user was thrown back to the top');
});
check('screens with input, a position, or the map are left alone', () => {
  for (const name of ['fuel', 'price', 'pins', 'sos', 'survey', 'route', 'log', 'fish', 'bloom']) {
    assert.equal(refreshStatusView(name, () => assert.fail(name + ' was rebuilt'), { scrollTop: 0 }), false, name);
    assert.ok(!STATUS_VIEWS.includes(name), name);
  }
});
check('main.js rebuilds after the weather answer and after every area answer, at start and on the timer', () => {
  const main = readFileSync(new URL('../../frontend/src/main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.match(main, /const refreshView = \(\) => refreshStatusView\(currentView, show, \$\('#view'\)\);/);
  assert.match(main, /const refreshScreen = \(\) => \{[^}]*refreshView\(\);[^}]*\};/, 'refreshScreen must rebuild the current screen');
  const startup = main.split('\n').filter(line => line === 'loadWeekForecast().then(refreshView);');
  assert.equal(startup.length, 1, 'the first weather answer must rebuild the screen');
  const timer = main.slice(main.lastIndexOf('setInterval(() => {'), main.indexOf('}, REFRESH_INTERVAL_MS);', main.lastIndexOf('setInterval(() => {')));
  assert.match(timer, /loadWeekForecast\(\)\.then\(refreshView\);/, 'the timer must refresh the weather and rebuild');
  assert.match(timer, /loadAreaSpots\(refreshScreen\);/, 'the timer must refresh the area and rebuild');
  assert.match(main, /^loadAreaSpots\(refreshScreen\);/m, 'the first area answer must rebuild');
});
console.log('rerender check passed');
