import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Listing } from '@/lib/listings';

const navigationState = vi.hoisted(() => ({ search: '' }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(navigationState.search),
}));

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/lib/api', () => ({
  ApiError: class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  apiFetch: vi.fn(),
}));

import { apiFetch } from '@/lib/api';
import ListingsPage from '../../app/publicaciones/page';

const listing: Listing = {
  id: 'listing-1',
  title: 'Campera de prueba',
  description: 'Campera de abrigo en buen estado.',
  condition: 'very_good',
  priceArs: 15_000,
  deliveryModes: ['pickup_home'],
  midpointFeeArs: 0,
  allowOffers: true,
  location: 'Bahía Blanca',
  attributes: {},
  status: 'active',
  rejectionReason: null,
  submittedAt: null,
  publishedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  photos: [],
  category: null,
  seller: {
    id: 'seller-1',
    fullName: 'Vendedor Demo',
    bio: null,
    location: 'Bahía Blanca',
    avatarUrl: null,
    sellerVerified: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
};

describe('ListingsPage', () => {
  beforeEach(() => {
    navigationState.search = '';
    vi.clearAllMocks();
  });

  it('muestra las publicaciones que devuelve la API', async () => {
    const mockedApiFetch = vi.mocked(apiFetch);

    mockedApiFetch.mockImplementation(((path: string) => {
      if (path.startsWith('/categories')) {
        return Promise.resolve({ categories: [] });
      }

      return Promise.resolve({ listings: [listing] });
    }) as typeof apiFetch);

    render(<ListingsPage />);

    expect(screen.getByRole('heading', { name: 'Publicaciones' })).toBeInTheDocument();
    expect(await screen.findByText('Campera de prueba')).toBeInTheDocument();
    expect(screen.getByText('Vendedor Demo · Perfil verificado')).toBeInTheDocument();
  });

  it('vuelve a filtrar cuando cambia la categoría en la URL', async () => {
    const mockedApiFetch = vi.mocked(apiFetch);

    mockedApiFetch.mockImplementation(((path: string) => {
      if (path.startsWith('/categories')) {
        return Promise.resolve({ categories: [] });
      }

      return Promise.resolve({ listings: [listing] });
    }) as typeof apiFetch);

    const { rerender } = render(<ListingsPage />);

    await waitFor(() => {
      expect(mockedApiFetch).toHaveBeenCalledWith(expect.stringContaining('/listings?'));
    });

    navigationState.search = 'categoryId=child-category-id';
    rerender(<ListingsPage />);

    await waitFor(() => {
      expect(mockedApiFetch).toHaveBeenLastCalledWith(
        expect.stringContaining('categoryId=child-category-id')
      );
    });
  });

  it('muestra las subcategorías antes que las publicaciones al elegir un rubro', async () => {
    const mockedApiFetch = vi.mocked(apiFetch);

    mockedApiFetch.mockImplementation(((path: string) => {
      if (path.startsWith('/categories')) {
        return Promise.resolve({
          categories: [
            {
              id: 'parent-1',
              name: 'Ropa, calzado y accesorios',
              slug: 'moda',
              attributes: [],
              children: [{ id: 'child-1', name: 'Mujer', slug: 'moda-mujer', attributes: [] }],
            },
          ],
        });
      }

      return Promise.resolve({ listings: [listing] });
    }) as typeof apiFetch);

    navigationState.search = 'categoryId=parent-1';

    render(<ListingsPage />);

    expect(
      await screen.findByRole('heading', { name: 'Ropa, calzado y accesorios' })
    ).toBeInTheDocument();

    const subcategory = screen.getByRole('link', { name: 'Mujer' });
    expect(subcategory).toHaveAttribute('href', '/publicaciones?categoryId=child-1');
    expect(mockedApiFetch).not.toHaveBeenCalledWith(expect.stringContaining('/listings?'));
  });

  it('muestra las publicaciones de la subcategoría elegida', async () => {
    const mockedApiFetch = vi.mocked(apiFetch);

    mockedApiFetch.mockImplementation(((path: string) => {
      if (path.startsWith('/categories')) {
        return Promise.resolve({
          categories: [
            {
              id: 'parent-1',
              name: 'Ropa, calzado y accesorios',
              slug: 'moda',
              attributes: [],
              children: [{ id: 'child-1', name: 'Mujer', slug: 'moda-mujer', attributes: [] }],
            },
          ],
        });
      }

      return Promise.resolve({ listings: [listing] });
    }) as typeof apiFetch);

    navigationState.search = 'categoryId=child-1';

    render(<ListingsPage />);

    expect(await screen.findByRole('heading', { name: 'Mujer' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '← Volver a Ropa, calzado y accesorios' })
    ).toHaveAttribute('href', '/publicaciones?categoryId=parent-1');
    expect(await screen.findByText('Campera de prueba')).toBeInTheDocument();
    expect(mockedApiFetch).toHaveBeenCalledWith(expect.stringContaining('categoryId=child-1'));
  });
});
