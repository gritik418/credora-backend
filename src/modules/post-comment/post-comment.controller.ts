import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PostCommentService } from './post-comment.service';
import CreatePostCommentDto from './dto/create-post-comment.dto';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation/zod-validation.pipe';
import CreatePostCommentSchema from './schemas/create-post-comment.schema';
import { Request } from 'express';
import { AuthGuard } from 'src/common/guards/auth/auth.guard';
import {
  PaginationQuery,
  PaginationSchema,
} from 'src/common/schemas/pagination.schema';

@Controller('posts/:postId/comments')
@UseGuards(AuthGuard)
export class PostCommentController {
  constructor(private readonly postCommentService: PostCommentService) {}

  @HttpCode(HttpStatus.OK)
  @Get('')
  getComments(
    @Param('postId') postId: string,
    @Query(new ZodValidationPipe(PaginationSchema))
    pagination: PaginationQuery,
    @Req() req: Request,
  ) {
    return this.postCommentService.getComments(postId, req, pagination);
  }

  @HttpCode(HttpStatus.CREATED)
  @Post('')
  createComment(
    @Body(new ZodValidationPipe(CreatePostCommentSchema))
    data: CreatePostCommentDto,
    @Param('postId') postId: string,
    @Req() req: Request,
  ) {
    return this.postCommentService.createComment(postId, data, req);
  }

  @HttpCode(HttpStatus.OK)
  @Delete(':commentId')
  deleteComment(
    @Param('postId') postId: string,
    @Param('commentId') commentId: string,
    @Req() req: Request,
  ) {
    return this.postCommentService.deleteComment(postId, commentId, req);
  }
}
