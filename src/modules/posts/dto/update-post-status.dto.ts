import z from 'zod';
import UpdatePostStatusSchema from '../schemas/update-post-status.schema';

type UpdatePostStatusDto = z.infer<typeof UpdatePostStatusSchema>;

export default UpdatePostStatusDto;
