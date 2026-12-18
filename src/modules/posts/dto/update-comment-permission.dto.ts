import z from 'zod';
import UpdateCommentPermissionSchema from '../schemas/update-comment-permission.schema';

type UpdateCommentPermissionDto = z.infer<typeof UpdateCommentPermissionSchema>;

export default UpdateCommentPermissionDto;
