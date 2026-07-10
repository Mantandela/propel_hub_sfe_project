import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useListingFilters } from './useListingFilters';

const sampleListings = [
  {
    listing_id: '1',
    title: 'Sunny Studio',
    description: 'Bright compact unit near town',
    location: 'Kilimani',
    property_type: 'Studio',
    rent_amount: 20000,
    is_furnished: true,
  },
  {
    listing_id: '2',
    title: 'Family Apartment',
    description: 'Spacious three-bedroom unit',
    location: 'Westlands',
    property_type: 'Apartment',
    rent_amount: 80000,
    is_furnished: false,
  },
];

describe('useListingFilters', () => {
  it('returns all listings when no filters are applied', () => {
    const { result } = renderHook(() => useListingFilters(sampleListings));
    expect(result.current.filteredListings).toHaveLength(2);
  });

  it('filters by search query across title, description, and location', () => {
    const { result } = renderHook(() => useListingFilters(sampleListings));

    act(() => result.current.setSearchQuery('Westlands'));

    expect(result.current.filteredListings).toHaveLength(1);
    expect(result.current.filteredListings[0].title).toBe('Family Apartment');
  });

  it('filters by furnished status', () => {
    const { result } = renderHook(() => useListingFilters(sampleListings));

    act(() => result.current.setFilterFurnished('furnished'));

    expect(result.current.filteredListings).toHaveLength(1);
    expect(result.current.filteredListings[0].is_furnished).toBe(true);
  });

  it('excludes listings above the max rent threshold', () => {
    const { result } = renderHook(() => useListingFilters(sampleListings));

    act(() => result.current.setMaxRent(30000));

    expect(result.current.filteredListings).toHaveLength(1);
    expect(result.current.filteredListings[0].title).toBe('Sunny Studio');
  });

  it('resetFilters restores the full unfiltered list', () => {
    const { result } = renderHook(() => useListingFilters(sampleListings));

    act(() => {
      result.current.setSearchQuery('Westlands');
    });
    expect(result.current.filteredListings).toHaveLength(1);

    act(() => {
      result.current.resetFilters();
    });
    expect(result.current.filteredListings).toHaveLength(2);
  });
});