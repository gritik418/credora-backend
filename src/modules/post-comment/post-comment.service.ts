import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from 'src/database/prisma.service';
import CreatePostCommentDto from './dto/create-post-comment.dto';
import { PostCommentPermission, PostStatus } from 'generated/prisma/enums';
import { PostComment } from 'generated/prisma/client';

@Injectable()
export class PostCommentService {
  constructor(private readonly prismaService: PrismaService) {}

  async createComment(
    postId: string,
    data: CreatePostCommentDto,
    req: Request,
  ) {
    const userId = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
      },
      select: {
        id: true,
        commentPermission: true,
        status: true,
        authorId: true,
      },
    });

    if (!post) throw new BadRequestException('Post not found.');

    if (post.commentPermission === PostCommentPermission.NO_ONE) {
      throw new BadRequestException('Comments are disabled for this post.');
    }

    if (post.commentPermission === PostCommentPermission.CONNECTIONS) {
      const connection = await this.prismaService.connection.findFirst({
        where: {
          OR: [
            { userOneId: userId, userTwoId: post.authorId },
            { userOneId: post.authorId, userTwoId: userId },
          ],
        },
      });

      if (!connection) {
        throw new BadRequestException(
          'Only connections can comment on this post.',
        );
      }
    }

    let parentComment: PostComment | null = null;

    if (data.parentId) {
      parentComment = await this.prismaService.postComment.findUnique({
        where: {
          id: data.parentId,
          postId,
        },
      });

      if (!parentComment)
        throw new BadRequestException('Parent comment not found.');
    }

    const comment = await this.prismaService.postComment.create({
      data: {
        content: data.content,
        authorId: userId,
        postId,
        parentId: parentComment?.id ?? null,
      },
    });

    return {
      success: true,
      message: 'Comment created successfully.',
      data: { comment },
    };
  }
}
