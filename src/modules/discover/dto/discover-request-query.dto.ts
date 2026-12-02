import z from 'zod';
import DiscoverRequestQuerySchema from '../schemas/discover-request-query.schema';

type DiscoverRequestQueryDto = z.infer<typeof DiscoverRequestQuerySchema>;

export default DiscoverRequestQueryDto;
