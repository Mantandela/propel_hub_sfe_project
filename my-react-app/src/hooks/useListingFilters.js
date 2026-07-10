import { useState, useMemo } from 'react';

const DEFAULT_MAX_RENT = 250000;

/**
 * Holds filter UI state and derives filteredListings from a source list.
 * Usage: const { filteredListings, ...filterControls } = useListingFilters(listings);
 */
export function useListingFilters(listings) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All Types');
  const [maxRent, setMaxRent] = useState(DEFAULT_MAX_RENT);
  const [filterFurnished, setFilterFurnished] = useState('all');

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedType('All Types');
    setMaxRent(DEFAULT_MAX_RENT);
    setFilterFurnished('all');
  };

  const filteredListings = useMemo(() => {
    const query = searchQuery.toLowerCase();

    return listings.filter((item) => {
      const matchesSearch =
        item.title?.toLowerCase().includes(query) ||
        item.description?.toLowerCase().includes(query) ||
        item.location?.toLowerCase().includes(query);

      const matchesType = selectedType === 'All Types' || item.property_type === selectedType;
      const matchesRent = Number(item.rent_amount) <= maxRent;

      let matchesFurnished = true;
      if (filterFurnished === 'furnished') matchesFurnished = item.is_furnished === true;
      if (filterFurnished === 'unfurnished') matchesFurnished = item.is_furnished === false;

      return matchesSearch && matchesType && matchesRent && matchesFurnished;
    });
  }, [listings, searchQuery, selectedType, maxRent, filterFurnished]);

  return {
    searchQuery,
    setSearchQuery,
    selectedType,
    setSelectedType,
    maxRent,
    setMaxRent,
    filterFurnished,
    setFilterFurnished,
    resetFilters,
    filteredListings,
  };
}