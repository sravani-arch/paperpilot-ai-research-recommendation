import { Paper, SearchFilters } from "../types/paper";

export function matchesSearchFilters(
  paper: Paper,
  filters: SearchFilters
): boolean {
  if (filters.yearMin !== null) {
    if (paper.published_year === null || paper.published_year < filters.yearMin) {
      return false;
    }
  }

  if (filters.yearMax !== null) {
    if (paper.published_year === null || paper.published_year > filters.yearMax) {
      return false;
    }
  }

  if (filters.categories.length > 0) {
    const hasMatchingCategory = paper.categories.some((cat) =>
      filters.categories.includes(cat)
    );
    if (!hasMatchingCategory) {
      return false;
    }
  }

  return true;
}
