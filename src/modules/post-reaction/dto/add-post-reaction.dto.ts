import z from 'zod';
import AddPostReactionSchema from '../schemas/add-post-reaction.schema';

type AddPostReactionDto = z.infer<typeof AddPostReactionSchema>;

export default AddPostReactionDto;
