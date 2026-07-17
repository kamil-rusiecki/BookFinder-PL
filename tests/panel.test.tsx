import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

import { AvailabilityPanel } from '../src/content/AvailabilityPanel';

const providers = [
  { id: 'legimi', name: 'Legimi' },
  { id: 'storytel', name: 'Storytel' },
];

describe('panel dostępności', () => {
  it('pokazuje ładowanie przed nadejściem wyników', () => {
    render(
      <AvailabilityPanel
        providers={providers}
        results={new Map()}
        consentRequired={false}
        onOpenConsent={() => undefined}
      />,
    );
    expect(screen.getAllByText(/Sprawdzanie/)).toHaveLength(2);
  });

  it('tworzy bezpośredni link tylko dla wyniku aktywnego', () => {
    render(
      <AvailabilityPanel
        providers={providers}
        results={new Map([
          [
            'legimi',
            {
              providerId: 'legimi',
              status: 'found',
              url: 'https://www.legimi.pl/ebook/solaris',
              formats: ['ebook'],
            },
          ],
          ['storytel', { providerId: 'storytel', status: 'not_found' }],
        ])}
        consentRequired={false}
        onOpenConsent={() => undefined}
      />,
    );
    expect(screen.getByRole('link', { name: /Legimi/ }).getAttribute('href')).toBe(
      'https://www.legimi.pl/ebook/solaris',
    );
    expect(screen.queryByRole('link', { name: /Storytel/ })).toBeNull();
  });

  it('nie uruchamia wyszukiwania i kieruje do zgody', () => {
    const openConsent = vi.fn();
    render(
      <AvailabilityPanel
        providers={providers}
        results={new Map()}
        consentRequired
        onOpenConsent={openConsent}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Otwórz ekran zgody/ }));
    expect(openConsent).toHaveBeenCalledOnce();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
