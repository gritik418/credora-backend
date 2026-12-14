import z from 'zod';
import CreatePostCommentSchema from '../schemas/create-post-comment.schema';

type CreatePostCommentDto = z.infer<typeof CreatePostCommentSchema>;

export default CreatePostCommentDto;
