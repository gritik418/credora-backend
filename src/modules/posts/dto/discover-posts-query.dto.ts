import z from 'zod';
import DiscoverPostsQuerySchema from '../schemas/discover-posts-query.schema';

type DiscoverPostsQueryDto = z.infer<typeof DiscoverPostsQuerySchema>;

export default DiscoverPostsQueryDto;
