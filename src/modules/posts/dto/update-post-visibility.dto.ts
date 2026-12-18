import z from 'zod';
import UpdatePostVisibilitySchema from '../schemas/update-post-visibility.schema';

type UpdatePostVisibilityDto = z.infer<typeof UpdatePostVisibilitySchema>;

export default UpdatePostVisibilityDto;
