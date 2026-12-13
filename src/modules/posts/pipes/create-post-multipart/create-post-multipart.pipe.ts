import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import CreatePostSchema from '../../schemas/create-post.schema';

@Injectable()
export class CreatePostMultipartPipe implements PipeTransform {
  transform(body: Record<string, unknown>) {
    if (typeof body?.data !== 'string') {
      throw new BadRequestException('Post data is required.');
    }

    let parsedData: unknown;

    try {
      parsedData = JSON.parse(body.data);
    } catch {
      throw new BadRequestException('Invalid post data format.');
    }

    const result = CreatePostSchema.safeParse(parsedData);

    if (!result.success) {
      throw new BadRequestException({
        message: 'Post validation failed.',
        errors: result.error.flatten(),
      });
    }

    return result.data;
  }
}
