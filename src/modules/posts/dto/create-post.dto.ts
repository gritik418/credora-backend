import z from 'zod';
import CreatePostSchema, {
  PostAchievementSchema,
  PostMediaSchema,
  PostProjectSchema,
} from '../schemas/create-post.schema';

export type CreatePostDto = z.infer<typeof CreatePostSchema>;
export type PostMediaDto = z.infer<typeof PostMediaSchema>;
export type PostProjectDto = z.infer<typeof PostProjectSchema>;
export type PostAchievementDto = z.infer<typeof PostAchievementSchema>;

export default CreatePostDto;
