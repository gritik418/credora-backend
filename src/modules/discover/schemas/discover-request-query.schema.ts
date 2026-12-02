import z from 'zod';

const DiscoverRequestQuerySchema = z.object({
  searchQuery: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export default DiscoverRequestQuerySchema;
