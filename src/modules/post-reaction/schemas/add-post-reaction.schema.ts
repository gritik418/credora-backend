import z from 'zod';
import { PostReactionType } from 'generated/prisma/enums';

const AddPostReactionSchema = z.object({
  type: z.enum(PostReactionType).default(PostReactionType.LIKE),
});

export default AddPostReactionSchema;
