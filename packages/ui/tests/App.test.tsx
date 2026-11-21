import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import {
  analyzeDraft,
  createDraft,
  loadProject,
  transitionDraft,
} from '../src/api/client';
import { draft } from './fixtures/draft';

vi.mock('../src/api/client', () => ({
  analyzeDraft: vi.fn(),
  createDraft: vi.fn(),
  transitionDraft: vi.fn(),
  exportDraft: vi.fn(),
  listProjects: vi.fn(),
  loadProject: vi.fn(),
  saveProject: vi.fn(),
  shareProject: vi.fn(),
}));
vi.mock('@clerk/clerk-react', () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => children,
  SignInButton: () => null,
  UserButton: () => null,
  useAuth: () => ({ isSignedIn: false, getToken: vi.fn() }),
}));

function renderApp() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <App />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.mocked(createDraft).mockResolvedValue(draft);
  vi.mocked(analyzeDraft).mockResolvedValue({
    draft,
    questions: [
      {
        field: 'purpose',
        title: 'What should this robot accomplish?',
        why: 'Goals shape the design.',
      },
    ],
    architectures: [
      {
        id: 'torso',
        title: 'Expressive torso',
        description: 'Talk and wave from a stable base.',
        supports: ['speech', 'gestures'],
        fitsRequirements: true,
        reasons: ['No walking required'],
        tradeoffs: ['Stationary'],
        support: 'exploration-only',
      },
    ],
    subsystems: [],
    parts: [],
    report: {
      isComplete: false,
      results: [],
      summary: 'Requirements remain unknown',
    },
    bom: {
      rows: [],
      knownSubtotalCents: 0,
      isPriceComplete: false,
      exclusions: ['Shipping'],
    },
  });
});
afterEach(cleanup);

describe('goal-first discovery', () => {
  it('asks the humanoid goal before showing a parts table', async () => {
    renderApp();
    fireEvent.click(
      screen.getByRole('button', { name: 'humanoid that talks and waves' }),
    );
    await screen.findByLabelText('Purpose');
    expect(screen.getByText('Define the mission')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(createDraft).toHaveBeenCalledWith('humanoid that talks and waves');
  });

  it('keeps unknown requirements and budget visibly unknown', async () => {
    localStorage.setItem('robopartdiscover.draft.v1', JSON.stringify(draft));
    renderApp();
    expect(
      ((await screen.findByLabelText('Purpose')) as HTMLSelectElement).value,
    ).toBe('unknown');
    expect(
      (screen.getByLabelText('Budget (USD)') as HTMLInputElement).value,
    ).toBe('');
    expect(screen.getAllByText('Unknown').length).toBeGreaterThan(0);
  });

  it('explicitly reports malformed local draft data without silently loading it', () => {
    localStorage.setItem('robopartdiscover.draft.v1', '{"version":1}');
    renderApp();
    expect(screen.getByRole('alert').textContent).toContain(
      'Saved local draft is invalid',
    );
    expect(
      screen.getByRole('heading', {
        name: 'Start with a goal. Not a shopping cart.',
      }),
    ).toBeTruthy();
  });

  it('labels architecture options as exploration-only rather than purchase-ready', async () => {
    localStorage.setItem('robopartdiscover.draft.v1', JSON.stringify(draft));
    renderApp();
    await waitFor(() => expect(analyzeDraft).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Architecture' }));
    expect(await screen.findByText('Exploration only')).toBeTruthy();
    expect(screen.getByText('Stationary')).toBeTruthy();
    expect(screen.queryByText('Purchase ready')).toBeNull();
  });

  it('persists accepted mission transitions locally and provides save feedback', async () => {
    const revised = { ...draft, revision: 1 };
    vi.mocked(transitionDraft).mockResolvedValue(revised);
    localStorage.setItem('robopartdiscover.draft.v1', JSON.stringify(draft));
    renderApp();
    await screen.findByLabelText('Purpose');
    await waitFor(() =>
      expect(
        screen
          .getByRole('button', { name: 'Save mission & compare architectures' })
          .hasAttribute('disabled'),
      ).toBe(false),
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Save mission & compare architectures',
      }),
    );
    await screen.findByText('Saved locally on this browser. Draft revision 1.');
    expect(transitionDraft).toHaveBeenCalledWith(draft, {
      action: 'brief',
      brief: expect.objectContaining({ purpose: 'unknown', budgetCents: null }),
    });
    expect(
      JSON.parse(localStorage.getItem('robopartdiscover.draft.v1') ?? '{}'),
    ).toEqual(revised);
    expect(
      screen.getByRole('heading', { name: 'Compare architectures' }),
    ).toBeTruthy();
  });

  it('opens shared snapshots read-only and starts an independent local copy explicitly', async () => {
    window.history.replaceState(null, '', `/?project=${draft.id}`);
    vi.mocked(loadProject).mockResolvedValue({
      id: draft.id,
      revision: 4,
      draft,
    });
    renderApp();
    await screen.findByRole('heading', { name: 'Mission snapshot' });
    expect(screen.queryByLabelText('Purpose')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Advanced mode' })).toBeNull();
    expect(localStorage.getItem('robopartdiscover.draft.v1')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Start a new local copy' }),
    );
    await screen.findByLabelText('Purpose');
    const stored: unknown = JSON.parse(
      localStorage.getItem('robopartdiscover.draft.v1') ?? '{}',
    );
    expect(stored).toEqual(
      expect.objectContaining({ revision: 0, brief: draft.brief }),
    );
    expect(stored).not.toEqual(expect.objectContaining({ id: draft.id }));
    expect(window.location.search).toBe('');
  });
});
