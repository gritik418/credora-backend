import { Request } from 'express';
import { Skill } from 'generated/prisma/client';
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

type Location = {
  city?: string;
  state?: string;
  country?: string;
};

export interface DiscoveredPersonDto {
  id: string;
  name: string;
  username: string;
  headline: string;
  location: Location;
  avatar: string;
  initials: string;
  skills: Skill[];
  mutualConnections: DiscoveredConnection[];
  isVerified?: boolean;
}

export interface DiscoveredConnection {
  id: string;
  name: string;
  email: string;
  avatar: string;
  username: string;
  isVerified: boolean;
}
