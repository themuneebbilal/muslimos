import React from 'react';
import { IconClock, IconHeart, IconQuran, IconShield } from './Icons';
import { Card, Hero, IconBadge, Page, PageHeader } from './ui';
import pkg from '../../package.json';
import '../styles/pages/about.css';

const VERSION = pkg.version || '1.0.0';

const SECTIONS = [
  {
    icon: <IconQuran size={18} />,
    tone: 'gold',
    title: 'Islamic content',
    lead: 'MuslimOS strives for accuracy, but it is not a fatwa service and does not replace qualified scholarship.',
    body: 'Duas, adhkar, hadith and ritual guides are provided for learning and convenience. Some topics have legitimate differences between scholars and madhahib. When practice depends on school-specific rulings, local masjid guidance or personal circumstance, consult a qualified teacher or scholar.',
  },
  {
    icon: <IconClock size={18} />,
    tone: 'accent',
    title: 'Prayer times',
    lead: 'Prayer times are calculated estimates based on your location, method and device data.',
    body: 'Times may differ slightly from your local masjid timetable because of calculation methods, elevation, horizons, daylight assumptions and location accuracy. Where it matters, prefer your local masjid or a trusted community schedule.',
  },
  {
    icon: <IconShield size={18} />,
    tone: 'sky',
    title: 'Privacy and data',
    lead: 'Your personal data stays on your device unless a feature needs to fetch remote content.',
    body: 'Journal entries, bookmarks, streaks and settings are stored locally. Clearing browser or app data removes them, so use Export in Settings if you want a backup.',
  },
  {
    icon: <IconHeart size={18} />,
    tone: 'rose',
    title: 'Scope of the app',
    lead: 'MuslimOS is meant to support worship and learning, not to overwhelm it.',
    body: 'The goal is a respectful, useful companion: free, no ads and open source. If a feature feels distracting, misleading or spiritually off in practice, that feedback is valuable and should shape the product.',
  },
];

const LINKS = [
  { label: 'GitHub', href: 'https://github.com/', external: true },
  { label: 'Website', href: 'https://muneebbilal.com', external: true },
  { label: 'Contact', href: 'mailto:hello@muneebbilal.com' },
];

export default function AboutPage() {
  return (
    <Page className="ab-page">
      <PageHeader eyebrow="App" title="About" titleAr="عن التطبيق" subtitle="Free. No ads. Open source." />

      <Hero className="ab-hero">
        <p className="ab-bismillah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <h2 className="ab-hero-title">MuslimOS</h2>
        <p className="ab-hero-mission">
          A calm, private companion for prayer, Quran and daily remembrance. Built with care for the ummah,
          and kept free of ads and distractions.
        </p>
      </Hero>

      <div className="ab-grid">
        {SECTIONS.map((s) => (
          <Card key={s.title} className="ab-card" as="article">
            <div className="ab-card-head">
              <IconBadge tone={s.tone}>{s.icon}</IconBadge>
              <h2 className="ab-card-title">{s.title}</h2>
            </div>
            <p className="ab-card-lead">{s.lead}</p>
            <p className="ab-card-body">{s.body}</p>
          </Card>
        ))}
      </div>

      <Card className="ab-footer">
        <div className="ab-footer-copy">
          <div className="ab-footer-title">Made by Muneeb Bilal</div>
          <div className="ab-footer-sub">
            Found an error? Please get in touch. <span className="ui-tabular">Version {VERSION}</span>
          </div>
        </div>
        <nav className="ab-links" aria-label="MuslimOS links">
          {LINKS.map((link) => (
            <a
              key={link.label}
              className="ui-btn secondary ab-link"
              href={link.href}
              {...(link.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </Card>
    </Page>
  );
}
