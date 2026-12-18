import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { AuthGuard } from 'src/common/guards/auth/auth.guard';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation/zod-validation.pipe';
import {
  PaginationQuery,
  PaginationSchema,
} from 'src/common/schemas/pagination.schema';
import CreatePostDto from './dto/create-post.dto';
import { CreatePostMultipartPipe } from './pipes/create-post-multipart/create-post-multipart.pipe';
import { MediaValidationPipe } from './pipes/media-validation/media-validation.pipe';
import { PostsService } from './posts.service';
import { MediaFile } from './types/post-media.types';
import DiscoverPostsQuerySchema from './schemas/discover-posts-query.schema';
import DiscoverPostsQueryDto from './dto/discover-posts-query.dto';
import UpdatePostVisibilitySchema from './schemas/update-post-visibility.schema';
import UpdatePostVisibilityDto from './dto/update-post-visibility.dto';
import UpdateCommentPermissionSchema from './schemas/update-comment-permission.schema';
import UpdateCommentPermissionDto from './dto/update-comment-permission.dto';

@Controller('posts')
@UseGuards(AuthGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  getPublicPosts(
    @Req() req: Request,
    @Query(new ZodValidationPipe(PaginationSchema)) pagination: PaginationQuery,
  ) {
    return this.postsService.getPublicPosts(req, pagination);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FilesInterceptor('media'))
  create(
    @Body(new CreatePostMultipartPipe()) data: CreatePostDto,
    @UploadedFiles(new MediaValidationPipe()) media: MediaFile[] | null,
    @Req() req: Request,
  ) {
    return this.postsService.createPost(data, media, req);
  }

  @Get('trending-hashtags')
  @HttpCode(HttpStatus.OK)
  getTrendingHashtags(@Req() req: Request) {
    return this.postsService.getTrendingHashtags(req);
  }

  @Get('discover')
  @HttpCode(HttpStatus.OK)
  discoverPosts(
    @Query(new ZodValidationPipe(DiscoverPostsQuerySchema))
    query: DiscoverPostsQueryDto,
    @Req() req: Request,
    @Query(new ZodValidationPipe(PaginationSchema)) pagination: PaginationQuery,
  ) {
    return this.postsService.discoverPosts(query, req, pagination);
  }

  @Get('archived')
  @HttpCode(HttpStatus.OK)
  getArchivedPosts(@Req() req: Request) {
    return this.postsService.getArchivedPosts(req);
  }

  @Get('network')
  @HttpCode(HttpStatus.OK)
  getNetworkPosts(
    @Req() req: Request,
    @Query(new ZodValidationPipe(PaginationSchema)) pagination: PaginationQuery,
  ) {
    return this.postsService.getNetworkPosts(req, pagination);
  }

  @Get(':postId')
  @HttpCode(HttpStatus.OK)
  getPostById(@Param('postId') postId: string, @Req() req: Request) {
    return this.postsService.getPostById(postId, req);
  }

  @Delete(':postId')
  @HttpCode(HttpStatus.OK)
  deletePost(@Param('postId') postId: string, @Req() req: Request) {
    return this.postsService.deletePost(postId, req);
  }

  @Patch(':postId/archive')
  @HttpCode(HttpStatus.OK)
  archivePost(@Param('postId') postId: string, @Req() req: Request) {
    return this.postsService.archivePost(postId, req);
  }

  @Patch(':postId/trash')
  @HttpCode(HttpStatus.OK)
  movePostToTrash(@Param('postId') postId: string, @Req() req: Request) {
    return this.postsService.movePostToTrash(postId, req);
  }

  @Patch(':postId/visibility')
  @HttpCode(HttpStatus.OK)
  updatePostVisibility(
    @Param('postId') postId: string,
    @Body(new ZodValidationPipe(UpdatePostVisibilitySchema))
    data: UpdatePostVisibilityDto,
    @Req() req: Request,
  ) {
    return this.postsService.updatePostVisibility(postId, data, req);
  }

  @Patch(':postId/comment-permission')
  @HttpCode(HttpStatus.OK)
  updateCommentPermission(
    @Param('postId') postId: string,
    @Body(new ZodValidationPipe(UpdateCommentPermissionSchema))
    data: UpdateCommentPermissionDto,
    @Req() req: Request,
  ) {
    return this.postsService.updateCommentPermission(postId, data, req);
  }
}
