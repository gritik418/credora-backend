import { PostStatus } from 'generated/prisma/enums';
import z from 'zod';

const UpdatePostStatusSchema = z.object({
  status: z.enum(PostStatus),
});

export default UpdatePostStatusSchema;
