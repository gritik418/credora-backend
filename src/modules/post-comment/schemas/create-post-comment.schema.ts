import z from 'zod';

const CreatePostCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(1000, 'Comment cannot exceed 1000 characters.'),
  parentId: z.uuid('Invalid parent comment ID.').optional().nullable(),
});

export default CreatePostCommentSchema;
