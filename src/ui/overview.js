// Static overlays on the map: today's date chip and the (sample) time-of-day strip.
import { $ } from '../utils.js';
import { apiFromAddressBar } from '../config.js';
import { areaSpots } from '../services/area-spots.js';

const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric' };

// The date chip shows today, except in the local demo (an http api= on a loopback host in the address bar): there the data is a frozen
// run of a past day, so the chip shows the DATE OF THE DATA, taken from the API's own `date` field of a normal (ok)
// answer, never from the URL parameter. Everything else (no api=, a non-loopback API, any non-ok answer) shows today.
export function dataDateForChip() {
  if (apiFromAddressBar() === '' || areaSpots.state !== 'ok' || !areaSpots.dataDate) return null;
  return areaSpots.dataDate;
}

export function renderOverview() {
  const dataDate = dataDateForChip();
  const label = dataDate
    ? new Date(dataDate + 'T00:00:00Z').toLocaleDateString('th-TH-u-ca-buddhist', { ...DATE_OPTIONS, timeZone: 'UTC' })
    : new Date().toLocaleDateString('th-TH-u-ca-buddhist', DATE_OPTIONS);
  $('#date').innerHTML = label + '<em>ข้อมูลล่าสุด</em>';
  $('#tl').innerHTML = '<b>วันนี้</b>' +
    ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']
      .map((t, i) => `<button class="${i == 2 ? 'on' : ''}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${t}</button>`)
      .join('') +
    '<s>ตัวอย่าง · ไม่ใช่ข้อมูลจริง</s>';
}
