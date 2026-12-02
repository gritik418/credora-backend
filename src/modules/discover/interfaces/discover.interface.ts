import { Request } from 'express';
import { PaginationQuery } from 'src/common/schemas/pagination.schema';

export interface DiscoverRequestDto {
  searchQuery?: string;
  pagination: PaginationQuery;
  filter?: {
    city?: string;
    state?: string;
    country?: string;
  };
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  req: Request;
}
