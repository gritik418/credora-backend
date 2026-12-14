import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { PostCommentService } from './post-comment.service';
import CreatePostCommentDto from './dto/create-post-comment.dto';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation/zod-validation.pipe';
import CreatePostCommentSchema from './schemas/create-post-comment.schema';
import { Request } from 'express';
import { AuthGuard } from 'src/common/guards/auth/auth.guard';

@Controller('post-comment')
@UseGuards(AuthGuard)
export class PostCommentController {
  constructor(private readonly postCommentService: PostCommentService) {}

  @Post('')
  createComment(
    @Body(new ZodValidationPipe(CreatePostCommentSchema))
    data: CreatePostCommentDto,
    @Param('postId') postId: string,
    @Req() req: Request,
  ) {
    return this.postCommentService.createComment(postId, data, req);
  }
}
