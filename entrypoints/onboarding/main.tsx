import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';

import { getSettings, saveSettings } from '../../src/storage';
import './style.css';

function OnboardingApp() {
  const [currentConsent, setCurrentConsent] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void getSettings().then((settings) => setCurrentConsent(settings.consentGranted));
  }, []);

  const choose = async (consentGranted: boolean) => {
    const settings = await getSettings();
    await saveSettings({ ...settings, consentGranted });
    setCurrentConsent(consentGranted);
    setSaved(true);
  };

  return (
    <main class="page">
      <img src="/icon-96.svg" width="88" height="88" alt="" />
      <p class="eyebrow">Pierwsze uruchomienie</p>
      <h1>Włącz automatyczne wyszukiwanie</h1>
      <p class="lead">
        BookFinder PL może sprawdzać, czy oglądana książka jest dostępna w Legimi, Storytel i źródłach dodanych przez Ciebie.
      </p>
      <section>
        <h2>Jakie dane są przekazywane?</h2>
        <ul>
          <li>tytuł książki, autor oraz ISBN, jeśli jest widoczny na stronie;</li>
          <li>tylko do włączonych dostawców, aby wykonać wyszukiwanie;</li>
          <li>bez adresu oglądanej strony, danych konta, historii i analityki.</li>
        </ul>
        <p>
          Zapytania nie są zapisywane przez rozszerzenie. Własne źródła otrzymują dostęp wyłącznie po osobnej zgodzie Firefoxa dla wskazanej domeny.
        </p>
      </section>
      <div class="actions">
        <button class="accept" type="button" onClick={() => void choose(true)}>Wyrażam zgodę i włączam</button>
        <button type="button" onClick={() => void choose(false)}>Nie wyrażam zgody</button>
      </div>
      {saved ? (
        <div class="saved" role="status">
          <strong>{currentConsent ? 'Wyszukiwanie zostało włączone.' : 'Wyszukiwanie pozostaje wyłączone.'}</strong>
          <a href={browser.runtime.getURL('/options.html')}>Przejdź do ustawień</a>
        </div>
      ) : null}
      <p class="fineprint">Zgodę można w każdej chwili zmienić w ustawieniach rozszerzenia.</p>
    </main>
  );
}

render(<OnboardingApp />, document.getElementById('app')!);
