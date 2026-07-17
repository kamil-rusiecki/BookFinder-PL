import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';

import { validateCustomProvider } from '../../src/providers/custom';
import {
  DEFAULT_SETTINGS,
  getSettings,
  originPatternForTemplate,
  saveSettings,
} from '../../src/storage';
import type {
  BookFinderSettings,
  CustomProvider,
  ProviderResult,
  TestBookInput,
} from '../../src/types';

interface ProviderForm {
  id: string;
  name: string;
  searchUrlTemplate: string;
  item: string;
  title: string;
  author: string;
  link: string;
  isbn: string;
  testTitle: string;
  testAuthor: string;
  testIsbn: string;
}

const EMPTY_FORM: ProviderForm = {
  id: '',
  name: '',
  searchUrlTemplate: '',
  item: '',
  title: '',
  author: '',
  link: '',
  isbn: '',
  testTitle: 'Projekt Hail Mary',
  testAuthor: 'Andy Weir',
  testIsbn: '',
};

function providerFromForm(form: ProviderForm): CustomProvider {
  return {
    id: form.id || crypto.randomUUID(),
    name: form.name.trim(),
    enabled: true,
    searchUrlTemplate: form.searchUrlTemplate.trim(),
    selectors: {
      item: form.item.trim(),
      title: form.title.trim(),
      link: form.link.trim(),
      ...(form.author.trim() ? { author: form.author.trim() } : {}),
      ...(form.isbn.trim() ? { isbn: form.isbn.trim() } : {}),
    },
  };
}

function formFromProvider(provider: CustomProvider): ProviderForm {
  return {
    id: provider.id,
    name: provider.name,
    searchUrlTemplate: provider.searchUrlTemplate,
    item: provider.selectors.item,
    title: provider.selectors.title,
    author: provider.selectors.author ?? '',
    link: provider.selectors.link,
    isbn: provider.selectors.isbn ?? '',
    testTitle: 'Projekt Hail Mary',
    testAuthor: 'Andy Weir',
    testIsbn: '',
  };
}

function testBookFromForm(form: ProviderForm): TestBookInput {
  return {
    title: form.testTitle.trim(),
    ...(form.testAuthor.trim() ? { author: form.testAuthor.trim() } : {}),
    ...(form.testIsbn.trim() ? { isbn: form.testIsbn.trim() } : {}),
  };
}

export function OptionsApp() {
  const [settings, setSettings] = useState<BookFinderSettings>(DEFAULT_SETTINGS);
  const [form, setForm] = useState<ProviderForm>(EMPTY_FORM);
  const [notice, setNotice] = useState('');
  const [testResult, setTestResult] = useState<ProviderResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getSettings().then(setSettings);
  }, []);

  const persist = async (next: BookFinderSettings, message: string) => {
    setSettings(next);
    await saveSettings(next);
    setNotice(message);
  };

  const toggleBuiltIn = async (id: 'legimi' | 'storytel', enabled: boolean) => {
    await persist(
      {
        ...settings,
        builtInProviders: { ...settings.builtInProviders, [id]: enabled },
      },
      'Zapisano ustawienia źródeł.',
    );
  };

  const requestOrigin = (provider: CustomProvider): Promise<boolean> => {
    const origin = originPatternForTemplate(provider.searchUrlTemplate);
    // Firefox requires permissions.request() to run synchronously from the
    // click handler. An awaited permissions.contains() here would consume the
    // transient user activation and make the request fail.
    return browser.permissions.request({ origins: [origin] });
  };

  const testProvider = async () => {
    setBusy(true);
    setNotice('');
    setTestResult(null);
    try {
      const provider = providerFromForm(form);
      validateCustomProvider(provider);
      if (!form.testTitle.trim()) throw new Error('Podaj testowy tytuł książki.');
      if (!(await requestOrigin(provider))) throw new Error('Nie przyznano dostępu do domeny.');
      const result = (await browser.runtime.sendMessage({
        type: 'TEST_CUSTOM_PROVIDER',
        provider,
        book: testBookFromForm(form),
      })) as ProviderResult;
      setTestResult(result);
      setNotice(
        result.status === 'found' || result.status === 'possible'
          ? 'Test zakończony poprawnie.'
          : 'Adapter działa, ale testowa książka nie została dopasowana.',
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nie udało się przetestować adaptera.');
    } finally {
      setBusy(false);
    }
  };

  const saveProvider = async () => {
    setBusy(true);
    setNotice('');
    try {
      const provider = providerFromForm(form);
      validateCustomProvider(provider);
      if (!(await requestOrigin(provider))) throw new Error('Nie przyznano dostępu do domeny.');
      const exists = settings.customProviders.some((item) => item.id === provider.id);
      const nextProviders = exists
        ? settings.customProviders.map((item) => (item.id === provider.id ? provider : item))
        : [...settings.customProviders, provider];
      await persist({ ...settings, customProviders: nextProviders }, 'Źródło zostało zapisane.');
      setForm(EMPTY_FORM);
      setTestResult(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nie udało się zapisać źródła.');
    } finally {
      setBusy(false);
    }
  };

  const toggleCustom = async (id: string, enabled: boolean) => {
    await persist(
      {
        ...settings,
        customProviders: settings.customProviders.map((provider) =>
          provider.id === id ? { ...provider, enabled } : provider,
        ),
      },
      'Zapisano ustawienia źródeł.',
    );
  };

  const removeProvider = async (provider: CustomProvider) => {
    const remaining = settings.customProviders.filter((item) => item.id !== provider.id);
    await persist({ ...settings, customProviders: remaining }, 'Źródło zostało usunięte.');
    const origin = originPatternForTemplate(provider.searchUrlTemplate);
    const originStillUsed = remaining.some((item) => {
      try {
        return originPatternForTemplate(item.searchUrlTemplate) === origin;
      } catch {
        return false;
      }
    });
    if (!originStillUsed) await browser.permissions.remove({ origins: [origin] });
    if (form.id === provider.id) setForm(EMPTY_FORM);
  };

  return (
    <main class="page">
      <header class="hero">
        <img src="/icon-96.svg" width="64" height="64" alt="" />
        <div>
          <p class="eyebrow">BookFinder PL</p>
          <h1>Ustawienia</h1>
          <p>Wybierz serwisy sprawdzane automatycznie na stronach książek.</p>
        </div>
      </header>

      <section class="card">
        <div class="section-heading">
          <div>
            <h2>Zgoda i prywatność</h2>
            <p>
              Status: <strong>{settings.consentGranted ? 'wyszukiwanie aktywne' : 'brak zgody'}</strong>
            </p>
          </div>
          <a class="secondary-button" href={browser.runtime.getURL('/onboarding.html')}>
            Zmień zgodę
          </a>
        </div>
      </section>

      <section class="card">
        <h2>Wbudowane źródła</h2>
        <label class="source-row">
          <span><strong>Legimi</strong><small>E-booki i audiobooki</small></span>
          <input
            type="checkbox"
            checked={settings.builtInProviders.legimi}
            onChange={(event) => void toggleBuiltIn('legimi', event.currentTarget.checked)}
          />
        </label>
        <label class="source-row">
          <span><strong>Storytel</strong><small>Polski katalog e-booków i audiobooków</small></span>
          <input
            type="checkbox"
            checked={settings.builtInProviders.storytel}
            onChange={(event) => void toggleBuiltIn('storytel', event.currentTarget.checked)}
          />
        </label>
      </section>

      <section class="card">
        <h2>Własne źródła HTML</h2>
        <p class="hint">
          Adapter odczytuje statyczny HTML. Nie uruchamia kodu JavaScript pobranej strony.
        </p>
        {settings.customProviders.length ? (
          <div class="source-list">
            {settings.customProviders.map((provider) => (
              <div class="source-row custom" key={provider.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={provider.enabled}
                    onChange={(event) => void toggleCustom(provider.id, event.currentTarget.checked)}
                  />
                  <span><strong>{provider.name}</strong><small>{provider.searchUrlTemplate}</small></span>
                </label>
                <div class="row-actions">
                  <button type="button" onClick={() => setForm(formFromProvider(provider))}>Edytuj</button>
                  <button class="danger" type="button" onClick={() => void removeProvider(provider)}>Usuń</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p class="empty">Nie dodano jeszcze własnych źródeł.</p>
        )}

        <div class="form-grid">
          <label>Nazwa źródła<input value={form.name} onInput={(e) => setForm({ ...form, name: e.currentTarget.value })} /></label>
          <label class="wide">Szablon URL wyszukiwania<input placeholder="https://example.pl/szukaj?q={title}" value={form.searchUrlTemplate} onInput={(e) => setForm({ ...form, searchUrlTemplate: e.currentTarget.value })} /></label>
          <label>Element wyniku<input placeholder=".result" value={form.item} onInput={(e) => setForm({ ...form, item: e.currentTarget.value })} /></label>
          <label>Tytuł<input placeholder=".title" value={form.title} onInput={(e) => setForm({ ...form, title: e.currentTarget.value })} /></label>
          <label>Link<input placeholder="a.details" value={form.link} onInput={(e) => setForm({ ...form, link: e.currentTarget.value })} /></label>
          <label>Autor (opcjonalnie)<input placeholder=".author" value={form.author} onInput={(e) => setForm({ ...form, author: e.currentTarget.value })} /></label>
          <label>ISBN (opcjonalnie)<input placeholder=".isbn" value={form.isbn} onInput={(e) => setForm({ ...form, isbn: e.currentTarget.value })} /></label>
        </div>

        <h3>Dane testowe</h3>
        <div class="form-grid">
          <label>Tytuł<input value={form.testTitle} onInput={(e) => setForm({ ...form, testTitle: e.currentTarget.value })} /></label>
          <label>Autor<input value={form.testAuthor} onInput={(e) => setForm({ ...form, testAuthor: e.currentTarget.value })} /></label>
          <label>ISBN<input value={form.testIsbn} onInput={(e) => setForm({ ...form, testIsbn: e.currentTarget.value })} /></label>
        </div>
        {testResult ? (
          <p class={`test-result ${testResult.status}`}>
            Wynik: {testResult.status}
            {testResult.matchedTitle ? ` — ${testResult.matchedTitle}` : ''}
          </p>
        ) : null}
        <div class="actions">
          <button class="secondary-button" disabled={busy} type="button" onClick={() => void testProvider()}>Testuj adapter</button>
          <button class="primary-button" disabled={busy} type="button" onClick={() => void saveProvider()}>{form.id ? 'Zapisz zmiany' : 'Dodaj źródło'}</button>
          {form.id ? <button type="button" onClick={() => setForm(EMPTY_FORM)}>Anuluj edycję</button> : null}
        </div>
      </section>

      {notice ? <p class="notice" role="status">{notice}</p> : null}
    </main>
  );
}
