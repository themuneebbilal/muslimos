import React from 'react';
import JUZ_DATA from '../../data/juzData';
import StarMedallion from './StarMedallion';
import { SURAH_BY_NUM } from './searchIndex';

export function filterJuz(query) {
  if (!query) return JUZ_DATA;
  const q = query.toLowerCase();
  return JUZ_DATA.filter((j) =>
    String(j.juz) === q
    || j.nameEn.toLowerCase().includes(q)
    || (SURAH_BY_NUM[j.start.s]?.nm || '').toLowerCase().includes(q)
  );
}

export default function JuzGrid({ juzList = JUZ_DATA, onOpenJuz }) {
  return (
    <div className="qr-juz-grid">
      {juzList.map((j) => {
        const startMeta = SURAH_BY_NUM[j.start.s];
        const endMeta = SURAH_BY_NUM[j.end.s];
        return (
          <button key={j.juz} type="button" className="qr-juz" onClick={() => onOpenJuz(j.juz)}>
            <span className="qr-juz-top">
              <StarMedallion>{j.juz}</StarMedallion>
              <span className="qr-juz-ar" lang="ar" dir="rtl">{j.name}</span>
            </span>
            <span className="qr-juz-name">{j.nameEn}</span>
            <span className="qr-juz-range">
              {startMeta?.nm || `Surah ${j.start.s}`} {j.start.s}:{j.start.a}
              <span aria-hidden="true"> → </span>
              {endMeta?.nm || `Surah ${j.end.s}`} {j.end.s}:{j.end.a}
            </span>
          </button>
        );
      })}
    </div>
  );
}
