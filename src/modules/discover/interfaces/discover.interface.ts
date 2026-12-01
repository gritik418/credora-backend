import { PaginationQuery } from 'src/common/schemas/pagination.schema';

export interface DiscoverQuery {
  searchQuery?: string;
  pagination: PaginationQuery;
  filter?: {
    city?: string;
    state?: string;
    country?: string;
  };
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
