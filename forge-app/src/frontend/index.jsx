import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, DatePicker, Heading, Inline, Lozenge, SectionMessage, Select, Stack, Strong, Text, Textfield, useProductContext } from '@forge/react';
import { invoke } from '@forge/bridge';
import { PLACES } from '../places.js';
import { coordinateProblem, planDay } from '../forecast.js';
import { PROTOTYPE_NOTE, SOURCE_NOTE, describe } from '../messages.js';

const CUSTOM = 'custom';
const OPTIONS = [
  ...PLACES.map(place => ({ label: `${place.name} coast (sample sea point)`, value: place.id })),
  { label: 'Other point (type latitude and longitude)', value: CUSTOM },
];
const LOZENGE = { stop: 'accent-red', caution: 'accent-yellow', unknown: 'accent-gray' };
const pad = number => String(number).padStart(2, '0');
// Today in the viewer's own time zone, written YYYY-MM-DD.
const today = (offsetDays = 0) => {
  const day = new Date();
  day.setDate(day.getDate() + offsetDays);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
};

const App = () => {
  const context = useProductContext();
  const issueKey = context && context.extension && context.extension.issue && context.extension.issue.key;
  const [issue, setIssue] = useState(null);
  const [placeId, setPlaceId] = useState(PLACES[0].id);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [date, setDate] = useState(today());
  const [dateKey, setDateKey] = useState(0);
  const [plan, setPlan] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState(null);

  useEffect(() => {
    if (!issueKey) return;
    invoke('getIssue', { issueKey })
      .then(found => {
        setIssue(found);
        const planned = planDay(found && found.ok ? found.dueDate : null, today());
        setPlan(planned);
        if (planned.date) {
          setDate(planned.date);
          setDateKey(key => key + 1);
        }
      })
      .catch(() => setIssue({ ok: false, reason: 'issue_unreadable' }));
  }, [issueKey]);

  const place = PLACES.find(item => item.id === placeId);
  const point = placeId === CUSTOM ? { lat, lon } : { lat: place.lat, lon: place.lon };
  const label = placeId === CUSTOM ? 'Custom point' : `${place.name} coast`;
  // Only for a typed point: why the check would refuse it. The preset coasts are always valid, so they never get a message.
  const pointProblem = placeId === CUSTOM ? coordinateProblem(lat, lon) : null;

  const check = async () => {
    setBusy(true);
    setPosted(null);
    try {
      const answer = await invoke('checkSea', { ...point, date });
      setResult(answer);
      // The forecast days are the point's own local days, so the viewer's date can be one day off: move the picker to the nearest day
      // the point has (the person presses Check again; nothing is checked for a day they did not see).
      if (answer && answer.reason === 'day_not_in_forecast' && answer.first && answer.last) {
        const nearest = date < answer.first ? answer.first : date > answer.last ? answer.last : date;
        if (nearest !== date) { setDate(nearest); setDateKey(key => key + 1); }
      }
    } catch (error) {
      setResult({ ok: false, reason: 'source_unavailable' });
    }
    setBusy(false);
  };

  const post = async () => {
    setBusy(true);
    try {
      setPosted(await invoke('postComment', { issueKey, ...point, date, label }));
    } catch (error) {
      setPosted({ ok: false, reason: 'comment_failed' });
    }
    setBusy(false);
  };

  const view = result ? describe(result) : null;
  const dayNote = !plan ? ''
    : plan.source === 'due_date' ? ' The day is the due date of this issue.'
    : plan.source === 'due_date_outside' ? ` The due date (${plan.due}) is outside the 7-day forecast: choose a day within it.`
    : ' This issue has no due date: choose the day.';

  return (
    <Stack space="space.200">
      <Heading size="medium">Sea check for this trip</Heading>
      <Text>
        {issue && issue.ok ? issue.summary : 'Choose the sea point and the day of the trip.'}
        {dayNote}
      </Text>
      <Select options={OPTIONS} value={OPTIONS.find(option => option.value === placeId)} onChange={option => { setPlaceId(option.value); setResult(null); setPosted(null); }} />
      {placeId === CUSTOM && (
        <Inline space="space.100">
          <Textfield placeholder="Latitude, e.g. 12.31" defaultValue="" onChange={event => { setLat(event.target.value); setResult(null); }} />
          <Textfield placeholder="Longitude, e.g. 100.92" defaultValue="" onChange={event => { setLon(event.target.value); setResult(null); }} />
        </Inline>
      )}
      {pointProblem && <SectionMessage appearance="error" title={pointProblem} />}
      <DatePicker
        key={`day-${dateKey}`}
        defaultValue={date}
        shouldShowCalendarButton
        minDate={today(-1)}
        maxDate={today(7)}
        onChange={value => { setDate(value); setResult(null); setPosted(null); }}
      />
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={busy} onClick={check}>Check the sea</Button>
        <Button isDisabled={busy || !result || !result.ok} onClick={post}>Post the result to this issue</Button>
      </Inline>
      {view && (
        <Stack space="space.100">
          <Inline space="space.100">
            <Lozenge appearance={LOZENGE[view.tone]}>{view.label}</Lozenge>
          </Inline>
          {result.ok && (
            <Text>
              <Strong>{result.day.date}</Strong>: highest wave {Number(result.day.wave.toFixed(1))} m, highest wind {Number(result.day.wind.toFixed(1))} km/h at {result.point.lat}, {result.point.lon}.
            </Text>
          )}
          <Text>{view.detail}</Text>
        </Stack>
      )}
      {posted && posted.ok && <SectionMessage appearance="success" title="Posted to this issue as a comment." />}
      {posted && !posted.ok && <SectionMessage appearance="error" title="The comment could not be posted. Check that you can comment on this issue." />}
      <SectionMessage appearance="warning" title={PROTOTYPE_NOTE} />
      <Text>{SOURCE_NOTE}</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
