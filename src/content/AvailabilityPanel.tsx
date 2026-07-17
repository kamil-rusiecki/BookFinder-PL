import type { DisplayProvider, ProviderResult } from '../types';

const styles = `
  :host {
    all: initial;
    display: block;
    width: 100%;
    min-width: 0;
  }
  * { box-sizing: border-box; }
  .panel {
    width: 100%;
    margin: 12px 0 14px;
    padding: 14px;
    border: 1px solid #d1d5db;
    border-radius: 12px;
    background: #fff;
    color: #17201a;
    font: 14px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    box-shadow: 0 2px 8px rgba(0, 0, 0, .06);
    max-width: 620px;
  }
  .heading { margin: 0 0 10px; font-size: 15px; font-weight: 700; }
  .buttons { display: flex; flex-wrap: wrap; gap: 8px; }
  .button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 8px 12px;
    border: 1px solid #15803d;
    border-radius: 9px;
    background: #15803d;
    color: #fff;
    font: 600 13px/1.2 system-ui, sans-serif;
    text-decoration: none;
  }
  .button:hover { background: #166534; }
  .button.possible { border-color: #b45309; background: #f59e0b; color: #281400; }
  .button.possible:hover { background: #d97706; }
  .button.disabled { border-color: #d1d5db; background: #f3f4f6; color: #6b7280; cursor: not-allowed; }
  .spinner { width: 12px; height: 12px; border: 2px solid #9ca3af; border-top-color: transparent; border-radius: 50%; animation: spin .8s linear infinite; }
  .message { margin: 0; color: #4b5563; }
  .consent { margin-top: 10px; border: 0; border-radius: 8px; padding: 8px 11px; background: #14532d; color: #fff; cursor: pointer; font-weight: 650; }
  .empty { color: #6b7280; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-color-scheme: dark) {
    .panel { background: #18211b; color: #f3f4f6; border-color: #374151; }
    .message, .empty { color: #cbd5e1; }
    .button.disabled { background: #27312a; border-color: #4b5563; color: #9ca3af; }
  }
`;

function formatLabel(formats: ProviderResult['formats']): string {
  if (!formats?.length) return '';
  return ` · ${formats.map((format) => (format === 'ebook' ? 'e-book' : 'audiobook')).join(' + ')}`;
}

function resultTitle(result: ProviderResult): string | undefined {
  if (!result.matchedTitle) return undefined;
  const author = result.matchedAuthor ? ` — ${result.matchedAuthor}` : '';
  return `${result.matchedTitle}${author}`;
}

interface Props {
  providers: DisplayProvider[];
  results: Map<string, ProviderResult>;
  consentRequired: boolean;
  onOpenConsent: () => void;
}

export function AvailabilityPanel({ providers, results, consentRequired, onOpenConsent }: Props) {
  return (
    <>
      <style>{styles}</style>
      <section class="panel" aria-label="Dostępność cyfrowa książki">
        <h2 class="heading">Dostępność cyfrowa</h2>
        {consentRequired ? (
          <div>
            <p class="message">Automatyczne wyszukiwanie jest wyłączone do czasu udzielenia zgody.</p>
            <button class="consent" type="button" onClick={onOpenConsent}>
              Otwórz ekran zgody
            </button>
          </div>
        ) : providers.length ? (
          <div class="buttons">
            {providers.map((provider) => {
              const result = results.get(provider.id) ?? {
                providerId: provider.id,
                status: 'loading' as const,
              };
              if ((result.status === 'found' || result.status === 'possible') && result.url) {
                return (
                  <a
                    key={provider.id}
                    class={`button${result.status === 'possible' ? ' possible' : ''}`}
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={resultTitle(result)}
                  >
                    {provider.name}
                    {result.status === 'possible' ? ' · możliwe trafienie' : formatLabel(result.formats)}
                  </a>
                );
              }

              const labels: Record<string, string> = {
                loading: 'Sprawdzanie…',
                permission_required: 'Brak uprawnienia',
                error: 'Błąd sprawdzania',
                not_found: 'Brak wyniku',
              };
              return (
                <span key={provider.id} class="button disabled" aria-disabled="true">
                  {result.status === 'loading' ? <span class="spinner" aria-hidden="true" /> : null}
                  {provider.name} · {labels[result.status] ?? 'Niedostępne'}
                </span>
              );
            })}
          </div>
        ) : (
          <p class="empty">Włącz co najmniej jedno źródło w ustawieniach rozszerzenia.</p>
        )}
      </section>
    </>
  );
}
