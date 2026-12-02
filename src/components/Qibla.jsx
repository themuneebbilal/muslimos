import React, { useEffect, useRef, useState } from 'react';
import { calculateQibla, distanceToKaaba, cardinalFor } from '../utils/qiblaCalc';
import { formatHomeLocation } from '../utils/homePageUtils';
import { logError } from '../utils/logger';
import { Page, PageHeader, Card, Button, cx } from './ui';
import '../styles/pages/prayer.css';

function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

function shortestAngleDelta(from, to) {
  return ((to - from + 540) % 360) - 180;
}

function getScreenAngle() {
  const angle = window.screen?.orientation?.angle;
  if (typeof angle === 'number') return angle;
  if (typeof window.orientation === 'number') return window.orientation;
  return 0;
}

function headingFromOrientation(event) {
  if (typeof event.webkitCompassHeading === 'number' && !Number.isNaN(event.webkitCompassHeading)) {
    return normalizeDegrees(event.webkitCompassHeading + getScreenAngle());
  }

  const { alpha, beta, gamma } = event;
  if ([alpha, beta, gamma].some((value) => typeof value !== 'number' || Number.isNaN(value))) {
    return null;
  }

  const alphaRad = alpha * (Math.PI / 180);
  const betaRad = beta * (Math.PI / 180);
  const gammaRad = gamma * (Math.PI / 180);

  const cX = Math.cos(betaRad) * Math.sin(gammaRad);
  const cY = Math.sin(betaRad) * Math.sin(gammaRad) * Math.cos(alphaRad) - Math.cos(gammaRad) * Math.sin(alphaRad);

  if (cX === 0 && cY === 0) return null;

  const heading = Math.atan2(cX, cY) * (180 / Math.PI);
  return normalizeDegrees(heading + getScreenAngle());
}

const hasOrientationApi = () => typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
const needsPermission = () => hasOrientationApi() && typeof window.DeviceOrientationEvent.requestPermission === 'function';

const polar = (r, deg) => {
  const rad = (deg - 90) * (Math.PI / 180);
  return [r * Math.cos(rad), r * Math.sin(rad)];
};

function starPoints(points, outer, inner, offset = 0) {
  const out = [];
  for (let i = 0; i < points * 2; i += 1) {
    const [x, y] = polar(i % 2 ? inner : outer, offset + (i * 180) / points);
    out.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return out.join(' ');
}

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const CARDINALS = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
const FACE_R = 176;
const KAABA_R = 100; // inside the inner ring, on the bearing line

/** Static compass rose; rotates with the device heading when a sensor is live. */
function CompassDial({ bearing, heading, live, aligned }) {
  const [kx, ky] = polar(KAABA_R, bearing);
  return (
    <div className={cx('qb-compass', aligned && 'aligned')}>
      <svg viewBox="-200 -200 400 400" role="img" aria-label={`Compass: the Qibla is ${Math.round(bearing)} degrees from north`}>
        {live && <path className="qb-lubber" d="M0 -186 L-8 -199 L8 -199 Z" />}
        <g transform={`rotate(${-heading})`}>
          <circle className="qb-face" r={FACE_R} />
          {TICKS.map((deg) => {
            const major = deg % 30 === 0;
            const [x1, y1] = polar(FACE_R - 4, deg);
            const [x2, y2] = polar(major ? FACE_R - 20 : FACE_R - 12, deg);
            return <line key={deg} className={cx('qb-tick', major && 'major')} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
          {TICKS.filter((d) => d % 30 === 0 && d % 90 !== 0).map((deg) => {
            const [x, y] = polar(FACE_R - 32, deg);
            return <text key={deg} className="qb-deg" x={x} y={y} textAnchor="middle" dominantBaseline="central">{deg}</text>;
          })}
          {CARDINALS.map(([label, deg]) => {
            const [x, y] = polar(FACE_R - 36, deg);
            return <text key={label} className={cx('qb-cardinal', label === 'N' && 'north')} x={x} y={y} textAnchor="middle" dominantBaseline="central">{label}</text>;
          })}
          <circle className="qb-face-inner" r={FACE_R - 56} />
          <circle className="qb-ring" r={FACE_R - 64} />
          <polygon className="qb-star-b" points={starPoints(4, 88, 88 * Math.SQRT1_2, 0)} />
          <polygon className="qb-star-b" points={starPoints(4, 88, 88 * Math.SQRT1_2, 45)} />
          <polygon className="qb-star-a" points={starPoints(8, 70, 30)} />
          <g transform={`rotate(${bearing})`}>
            <line className="qb-needle-tail" x1="0" y1="0" x2="0" y2="34" />
            <line className="qb-needle" x1="0" y1="0" x2="0" y2={-(KAABA_R - 14)} />
          </g>
          <circle className="qb-hub" r="8" />
          <g transform={`translate(${kx} ${ky}) rotate(${heading})`}>
            <circle className="qb-kaaba-halo" r="14" />
            <rect className="qb-kaaba" x="-6" y="-6" width="12" height="12" rx="1.5" />
            <rect className="qb-kaaba-band" x="-6" y="-2.8" width="12" height="2.2" />
          </g>
        </g>
      </svg>
    </div>
  );
}

const STATUS_COPY = {
  unsupported: 'This device has no compass sensor. Use the bearing with a physical compass.',
  'needs-permission': 'Allow motion access to turn the dial with your phone.',
  waiting: 'Looking for a compass sensor…',
  'no-data': 'No compass sensor found here. Face the bearing shown using a physical compass or a map.',
  live: 'Live compass. Turn until the Kaaba marker meets the pointer at the top.',
  denied: 'Motion access was denied. Allow it in your browser settings, then try again.',
  error: 'The compass could not be started on this device.',
};

export default function Qibla({ location }) {
  const [heading, setHeading] = useState(0);
  const [sensor, setSensor] = useState(() => {
    if (!hasOrientationApi()) return 'unsupported';
    return needsPermission() ? 'needs-permission' : 'waiting';
  });
  const headingRef = useRef(0);
  const listenerRef = useRef(null);

  const bearing = calculateQibla(location.lat, location.lng);
  const cardinal = cardinalFor(bearing);
  const distance = distanceToKaaba(location.lat, location.lng);
  const live = sensor === 'live';
  const aligned = live && Math.abs(shortestAngleDelta(heading, bearing)) <= 8;
  const place = formatHomeLocation(location);
  // How far to turn from north, and which way: a different reading from the bearing itself.
  const turnDeg = Math.round(bearing <= 180 ? bearing : 360 - bearing);
  const turnSide = bearing <= 180 ? 'right' : 'left';
  const coords = `${Math.abs(location.lat).toFixed(3)}°${location.lat >= 0 ? 'N' : 'S'}, ${Math.abs(location.lng).toFixed(3)}°${location.lng >= 0 ? 'E' : 'W'}`;

  function detachListener() {
    if (listenerRef.current) {
      window.removeEventListener('deviceorientationabsolute', listenerRef.current, true);
      window.removeEventListener('deviceorientation', listenerRef.current, true);
      listenerRef.current = null;
    }
  }

  function attachListener() {
    detachListener();
    const handleOrientation = (event) => {
      const nextHeading = headingFromOrientation(event);
      if (nextHeading === null) return; // desktop browsers fire empty events
      const smoothed = normalizeDegrees(
        headingRef.current + shortestAngleDelta(headingRef.current, nextHeading) * 0.22,
      );
      headingRef.current = smoothed;
      setHeading(smoothed);
      setSensor('live');
    };
    listenerRef.current = handleOrientation;
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    }
    window.addEventListener('deviceorientation', handleOrientation, true);
  }

  useEffect(() => {
    let timer;
    if (hasOrientationApi() && !needsPermission()) {
      attachListener();
      timer = window.setTimeout(() => {
        setSensor((s) => (s === 'waiting' ? 'no-data' : s));
      }, 1500);
    }
    return () => {
      window.clearTimeout(timer);
      detachListener();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function requestPermission() {
    try {
      const result = await window.DeviceOrientationEvent.requestPermission();
      if (result !== 'granted') {
        setSensor('denied');
        return;
      }
      setSensor('waiting');
      attachListener();
    } catch (error) {
      logError('qibla:permission', error);
      setSensor('error');
    }
  }

  const showButton = needsPermission() && (sensor === 'needs-permission' || sensor === 'denied' || sensor === 'error');
  let statusLabel = 'Compass off';
  if (aligned) statusLabel = 'Facing the Qibla';
  else if (live) statusLabel = 'Turn to align';
  else if (sensor === 'waiting') statusLabel = 'Checking sensor';

  return (
    <Page className="qb-page">
      <PageHeader
        eyebrow="Today"
        title="Qibla"
        titleAr="القبلة"
        subtitle={`Direction of the Kaaba from ${place}`}
      />

      <div className="qb-layout">
        <Card className="qb-stage" padding="lg">
          <CompassDial bearing={bearing} heading={live ? heading : 0} live={live} aligned={aligned} />
          <div className="qb-readout">
            <div className="qb-readout-value ui-tabular">{Math.round(bearing)}°<small>{cardinal.short}</small></div>
            <div className="qb-readout-sub">{cardinal.name} · from true north, clockwise</div>
          </div>
          <div className={cx('qb-status', live && 'live', aligned && 'aligned')} role="status">{statusLabel}</div>
        </Card>

        <div className="qb-facts">
          <div className="qb-fact-grid">
            <Card>
              <div className="ui-stat-label">Turn from north</div>
              <div className="ui-stat-value ui-tabular">{turnDeg}°<small>{turnSide}</small></div>
              <div className="ui-stat-hint ui-tabular">Exact bearing {bearing.toFixed(1)}°</div>
            </Card>
            <Card>
              <div className="ui-stat-label">Distance</div>
              <div className="ui-stat-value ui-tabular">{Math.round(distance).toLocaleString('en-US')}<small>km</small></div>
              <div className="ui-stat-hint">To the Kaaba, Makkah</div>
            </Card>
          </div>

          <Card>
            <div className="ui-eyebrow">Your location</div>
            <div className="qb-place">{place}</div>
            {place !== formatHomeLocation({ lat: location.lat, lng: location.lng }) && <div className="qb-coords ui-tabular">{coords}</div>}
          </Card>

          <Card className="qb-howto">
            <div className="ui-eyebrow">Using the compass</div>
            <p className="qb-sensor-note">{STATUS_COPY[sensor]}</p>
            {showButton && (
              <div className="qb-actions">
                <Button variant="primary" onClick={requestPermission}>
                  {sensor === 'needs-permission' ? 'Enable compass' : 'Try again'}
                </Button>
              </div>
            )}
            <ol className="qb-steps">
              <li>Hold the phone flat, away from metal, magnets and electronics.</li>
              <li>To calibrate, move it slowly in a figure-eight a few times.</li>
              <li>Turn your body until the Kaaba marker sits under the pointer at the top.</li>
            </ol>
            <p className="qb-howto-foot">
              The bearing follows the shortest path over the globe to the Kaaba, measured clockwise from true north.
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}
