import React from 'react';
import { MapPin, Search } from 'lucide-react';

export default function SearchBar({
  searchValue,
  locationValue,
  onSearchChange,
  onLocationChange,
  onSubmit,
  submitLabel = 'Search Jobs',
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit();
  };

  return (
    <form className="search-bar-box" onSubmit={handleSubmit}>
      <div className="search-input-wrap">
        <Search size={16} color="#697586" />
        <input
          type="text"
          placeholder="Job title, skill, or company"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="search-input-wrap">
        <MapPin size={16} color="#697586" />
        <input
          type="text"
          placeholder="Location (e.g. Bengaluru, Remote)"
          value={locationValue}
          onChange={(e) => onLocationChange(e.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-primary" style={{ height: 40 }}>
        {submitLabel}
      </button>
    </form>
  );
}
