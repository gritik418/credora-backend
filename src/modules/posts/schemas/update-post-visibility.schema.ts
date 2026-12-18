import { PostVisibility } from 'generated/prisma/enums';
import z from 'zod';

const UpdatePostVisibilitySchema = z.object({
  visibility: z.enum(PostVisibility),
});

export default UpdatePostVisibilitySchema;
