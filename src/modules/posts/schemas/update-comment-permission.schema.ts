import { PostCommentPermission } from 'generated/prisma/enums';
import z from 'zod';

const UpdateCommentPermissionSchema = z.object({
  commentPermission: z.enum(PostCommentPermission),
});

export default UpdateCommentPermissionSchema;
