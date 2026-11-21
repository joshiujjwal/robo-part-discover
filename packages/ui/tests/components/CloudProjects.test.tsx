import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CloudProjects } from '../../src/components/CloudProjects';
import {
  listProjects,
  loadProject,
  saveProject,
  shareProject,
  type Project,
} from '../../src/api/client';
import { draft } from '../fixtures/draft';

vi.mock('@clerk/clerk-react', () => ({
  useAuth: () => ({
    isSignedIn: true,
    userId: 'test-user',
    getToken: async () => 'test-token',
  }),
  UserButton: () => null,
  SignInButton: () => null,
}));
vi.mock('../../src/api/client', () => ({
  listProjects: vi.fn(),
  loadProject: vi.fn(),
  saveProject: vi.fn(),
  shareProject: vi.fn(),
}));

function renderCloud(project: Project | null = null) {
  const onLoad = vi.fn();
  const onSaved = vi.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <CloudProjects
        draft={draft}
        cloudProject={project}
        onLoad={onLoad}
        onSaved={onSaved}
      />
    </QueryClientProvider>,
  );
  return { onLoad, onSaved };
}

beforeEach(() => {
  vi.mocked(listProjects).mockResolvedValue([]);
  vi.mocked(saveProject).mockResolvedValue({
    id: draft.id,
    revision: 1,
    draft,
  });
  vi.mocked(shareProject).mockResolvedValue({
    id: draft.id,
    revision: 2,
    draft,
  });
});

describe('explicit private cloud persistence', () => {
  it('does not silently migrate local drafts and sends account tokens only after explicit save', async () => {
    const { onSaved } = renderCloud();
    await screen.findByText('No cloud projects yet.');
    expect(saveProject).not.toHaveBeenCalled();
    expect(shareProject).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Save local draft to private cloud' }),
    );
    await screen.findByText('Saved to private cloud. Version 1.');
    expect(saveProject).toHaveBeenCalledWith(draft, null, 'test-token');
    expect(onSaved).toHaveBeenCalledWith({ id: draft.id, revision: 1, draft });
    expect(shareProject).not.toHaveBeenCalled();
  });

  it('publishes a saved snapshot only after opt-in and uses its expected cloud revision', async () => {
    renderCloud({ id: draft.id, revision: 1, draft });
    expect(shareProject).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Enable public snapshot sharing' }),
    );
    await waitFor(() =>
      expect(shareProject).toHaveBeenCalledWith(
        draft.id,
        1,
        true,
        'test-token',
      ),
    );
    await screen.findByText(/Public sharing enabled/);
  });

  it('loads saved private projects through the authenticated API', async () => {
    const project = { id: draft.id, revision: 2, draft };
    vi.mocked(listProjects).mockResolvedValue([project]);
    vi.mocked(loadProject).mockResolvedValue(project);
    const { onLoad } = renderCloud();
    fireEvent.click(
      await screen.findByRole('button', {
        name: /humanoid that talks and waves/,
      }),
    );
    await waitFor(() => expect(onLoad).toHaveBeenCalledWith(project));
    expect(loadProject).toHaveBeenCalledWith(draft.id, 'test-token');
  });
});
