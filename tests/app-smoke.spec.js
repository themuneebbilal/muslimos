import { test, expect } from '@playwright/test';

async function isDesktopLayout(page) {
  return page.evaluate(() => window.innerWidth >= 1024);
}

const SIDEBAR_LABELS = {
  Home: 'Home',
  Prayer: 'Prayer Times',
  Quran: 'Al-Quran',
  Worship: 'Worship',
  Hadith: 'Hadith',
  Settings: 'Settings',
};
const TAB_PAGES = new Set(['Home', 'Prayer', 'Quran', 'Worship']);

async function openMenu(page) {
  await page.locator('.ui-tabbar').getByRole('button', { name: 'More' }).click();
  await expect(page.locator('.ui-side.open')).toBeVisible();
}

async function navigatePrimary(page, pageName) {
  if (await isDesktopLayout(page)) {
    await page.locator('.ui-side').getByRole('button', { name: SIDEBAR_LABELS[pageName], exact: true }).click();
    return;
  }
  if (TAB_PAGES.has(pageName)) {
    await page.locator('.ui-tabbar').getByRole('button', { name: pageName, exact: true }).click();
    return;
  }
  await openMenu(page);
  await page.locator('.ui-side').getByRole('button', { name: SIDEBAR_LABELS[pageName], exact: true }).click();
}

async function openSettings(page) {
  await navigatePrimary(page, 'Settings');
}

const pageTitle = (page, text) => page.locator('.ui-page-title').filter({ hasText: text });

async function ensureAutoplayOn(page) {
  const toggle = page.getByRole('switch', { name: 'Ayah autoplay' });
  if ((await toggle.getAttribute('aria-checked')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
}

async function playAyah(page, key) {
  await page.getByRole('button', { name: `Play ayah ${key}` }).click({ force: true });
}

async function installAudioHarness(page) {
  await page.addInitScript(() => {
    class MockAudio extends EventTarget {
      constructor() {
        super();
        this._src = '';
        this._currentTime = 0;
        this._duration = 400;
        this._playbackRate = 1;
        this.paused = true;
        this.error = null;
      }

      get src() { return this._src; }
      set src(value) {
        this._src = value;
        this._currentTime = 0;
        queueMicrotask(() => this.dispatchEvent(new Event('loadedmetadata')));
      }

      get currentTime() { return this._currentTime; }
      set currentTime(value) {
        this._currentTime = value;
        this.dispatchEvent(new Event('timeupdate'));
        this.dispatchEvent(new Event('seeked'));
      }

      get duration() { return this._duration; }
      set duration(value) { this._duration = value; }

      get playbackRate() { return this._playbackRate; }
      set playbackRate(value) { this._playbackRate = value; }

      play() {
        this.paused = false;
        this.dispatchEvent(new Event('play'));
        queueMicrotask(() => {
          this.dispatchEvent(new Event('playing'));
          this.dispatchEvent(new Event('timeupdate'));
        });
        return Promise.resolve();
      }

      pause() {
        this.paused = true;
        this.dispatchEvent(new Event('pause'));
      }

      load() {
        this._src = '';
        this._currentTime = 0;
      }
    }

    window.Audio = MockAudio;
  });

  await page.route('https://api.quran.com/api/v4/chapter_recitations/**/**', async (route) => {
    const url = new URL(route.request().url());
    const match = url.pathname.match(/chapter_recitations\/\d+\/(\d+)/);
    const surah = Number(match?.[1] || 1);
    const verseCount = surah === 1 ? 7 : 286;
    const timings = Array.from({ length: verseCount }, (_, index) => {
      const ayah = index + 1;
      const from = index * 1000;
      const to = from + 1000;
      return {
        verse_key: `${surah}:${ayah}`,
        timestamp_from: from,
        timestamp_to: to,
        segments: [
          [0, from, from + 250],
          [1, from + 250, from + 650],
          [2, from + 650, to],
        ],
      };
    });

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ audio_file: { audio_url: `https://example.com/surah-${surah}.mp3`, timestamps: timings } }),
    });
  });
}

test('home page renders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('.ui-hero').first()).toBeVisible();
});

test('primary navigation reaches all main sections', async ({ page }) => {
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await expect(pageTitle(page, 'Quran')).toBeVisible();
  await expect(page).toHaveURL(/#\/quran$/);

  await navigatePrimary(page, 'Worship');
  await expect(pageTitle(page, 'Worship')).toBeVisible();

  await navigatePrimary(page, 'Prayer');
  await expect(pageTitle(page, 'Prayer')).toBeVisible();

  await navigatePrimary(page, 'Hadith');
  await expect(pageTitle(page, 'Hadith')).toBeVisible();

  await navigatePrimary(page, 'Home');
  await expect(page).toHaveURL(/#\/$/);
});

test('deep links open the right screen', async ({ page }) => {
  await page.goto('/#/learn/salah');
  await expect(page.locator('.ui-page-title').first()).toBeVisible();
  await page.goto('/#/hadith/nawawi40');
  await expect(page.locator('.ui-page-title').first()).toBeVisible();
  await page.goto('/#/settings');
  await expect(pageTitle(page, 'Settings')).toBeVisible();
});

test('menu opens and closes', async ({ page }) => {
  await page.goto('/');

  if (await isDesktopLayout(page)) {
    await expect(page.locator('.ui-side')).toBeVisible();
    await expect(page.locator('.ui-side-overlay')).toBeHidden();
    return;
  }

  await page.getByRole('button', { name: 'Open menu' }).first().click();
  await expect(page.locator('.ui-side.open')).toBeVisible();
  await page.locator('.ui-side-overlay.open').click({ position: { x: 370, y: 400 } });
  await expect(page.locator('.ui-side.open')).toHaveCount(0);

  await openMenu(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('.ui-side.open')).toHaveCount(0);
});

test('surah and ayah playback never run together', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Fatihah').first().click();
  await page.evaluate(async () => {
    await window.__mosAudioManager.playSource({
      playbackMode: 'surah',
      src: 'https://example.com/fatihah-surah.mp3',
      reciter: 'ar.alafasy',
      currentSurah: 1,
    });
  });

  await expect.poll(async () => {
    return page.evaluate(() => window.__mosAudioManager.getState().playbackMode);
  }).toBe('surah');

  await expect(page.locator('.audio-bar')).toBeVisible();

  await playAyah(page, '1:1');

  await expect.poll(async () => {
    return page.evaluate(() => {
      const state = window.__mosAudioManager.getState();
      return `${state.playbackMode}:${state.currentVerseKey}`;
    });
  }).toBe('ayah:1:1');

  await expect(page.locator('.audio-bar')).toBeVisible();

  await page.evaluate(async () => {
    await window.__mosAudioManager.playSource({
      playbackMode: 'surah',
      src: 'https://example.com/fatihah-surah.mp3',
      reciter: 'ar.alafasy',
      currentSurah: 1,
    });
  });

  await expect.poll(async () => {
    return page.evaluate(() => {
      const state = window.__mosAudioManager.getState();
      return `${state.playbackMode}:${state.currentSurah}`;
    });
  }).toBe('surah:1');
});

test('ayah highlight stays in sync after play and seek', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Fatihah').first().click();
  await page.evaluate(async () => {
    await window.__mosAudioManager.playSource({
      playbackMode: 'surah',
      src: 'https://example.com/fatihah-surah.mp3',
      reciter: 'ar.alafasy',
      currentSurah: 1,
    });
  });

  await expect.poll(async () => {
    return page.evaluate(() => window.__mosAudioManager.getState().playbackMode);
  }).toBe('surah');

  await page.evaluate(() => {
    window.__mosAudioManager.seekTo(2.2);
  });

  await expect.poll(async () => {
    return page.locator('.ayah-card.active').textContent();
  }).toContain('1.3');

  await expect(page.locator('.ayah-card.active .karaoke-word.active')).toHaveCount(1);

  await page.evaluate(() => {
    window.__mosAudioManager.seekTo(4.3);
  });

  await expect.poll(async () => {
    return page.locator('.ayah-card.active').textContent();
  }).toContain('1.5');
});

test('ayah highlight only appears after playing and clears on pause', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Fatihah').first().click();
  await playAyah(page, '1:1');

  await expect.poll(async () => {
    return page.evaluate(() => {
      const state = window.__mosAudioManager.getState();
      return `${state.playbackMode}:${state.isPlaying}:${state.currentVerseKey}`;
    });
  }).toBe('ayah:true:1:1');

  await expect(page.locator('.ayah-card.active')).toContainText('1.1');
  await expect(page.locator('.audio-bar')).toBeVisible();

  await page.evaluate(() => window.__mosAudioManager.pause());

  await expect.poll(async () => page.locator('.ayah-card.active').count()).toBe(0);
});

test('long surah timing stays aligned through at least twenty ayahs', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Baqarah').first().click();
  await page.evaluate(async () => {
    await window.__mosAudioManager.playSource({
      playbackMode: 'surah',
      src: 'https://example.com/baqarah-surah.mp3',
      reciter: 'ar.alafasy',
      currentSurah: 2,
    });
  });

  await expect(page.locator('.audio-bar')).toBeVisible();

  await page.evaluate(() => {
    window.__mosAudioManager.seekTo(19.2);
  });

  await expect.poll(async () => {
    return page.locator('.ayah-card.active').textContent();
  }).toContain('2.20');
});

test('playing a surah from the list opens the reader view', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByRole('button', { name: 'Play Al-Fatihah' }).click();

  await expect(page.locator('.surah-banner')).toBeVisible();
  await expect(page.locator('.surah-banner')).toContainText('Al-Fatihah');
});

test('surah playback advances reader to the next surah when one finishes', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await navigatePrimary(page, 'Quran');
  await page.getByRole('button', { name: 'Play Al-Fatihah' }).click();
  await expect(page.locator('.surah-banner')).toContainText('Al-Fatihah');
  await expect.poll(async () => {
    return page.evaluate(() => {
      const state = window.__mosAudioManager.getState();
      return `${state.playbackMode}:${state.currentSurah}`;
    });
  }).toBe('surah:1');

  await page.evaluate(() => {
    window.__mosAudioManager.audio.dispatchEvent(new Event('ended'));
  });

  await expect.poll(async () => {
    return page.locator('.surah-banner').textContent();
  }).toContain('Al-Baqarah');
});

test('ayah autoplay setting advances to the next ayah', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await openSettings(page);
  await ensureAutoplayOn(page);

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Fatihah').first().click();
  await playAyah(page, '1:1');

  await page.evaluate(() => {
    window.__mosAudioManager.audio.dispatchEvent(new Event('ended'));
  });

  await expect.poll(async () => {
    return page.evaluate(() => window.__mosAudioManager.getState().currentVerseKey);
  }).toBe('1:2');
});

test('browser back returns to home instead of leaving the app', async ({ page }) => {
  await page.goto('/');

  await navigatePrimary(page, 'Hadith');
  await expect(pageTitle(page, 'Hadith')).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL(/#\/$/);
});

test('floating player next button advances to next ayah during ayah playback', async ({ page }) => {
  await installAudioHarness(page);
  await page.goto('/');

  await openSettings(page);
  await ensureAutoplayOn(page);

  await navigatePrimary(page, 'Quran');
  await page.getByText('Al-Fatihah').first().click();
  await playAyah(page, '1:1');

  await expect(page.locator('.audio-bar')).toBeVisible();
  await page.locator('.audio-bar').getByRole('button', { name: 'Next ayah' }).click();

  await expect.poll(async () => {
    return page.evaluate(() => window.__mosAudioManager.getState().currentVerseKey);
  }).toBe('1:2');
});

test('opening a surah updates the address and back returns to the list', async ({ page }) => {
  await page.goto('/#/quran');
  await page.getByText('Al-Fatihah').first().click();
  await expect(page.locator('.surah-banner')).toContainText('Al-Fatihah');
  await expect(page).toHaveURL(/#\/quran\/1$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/quran$/);
  await expect(page.locator('.surah-banner')).toHaveCount(0);
});
