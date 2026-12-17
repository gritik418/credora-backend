import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { PostComment, Prisma } from 'generated/prisma/client';
import {
  PostCommentPermission,
  PostStatus,
  PostVisibility,
} from 'generated/prisma/enums';
import { PaginationQuery } from 'src/common/schemas/pagination.schema';
import { PrismaService } from 'src/database/prisma.service';
import CreatePostCommentDto from './dto/create-post-comment.dto';
import { PaginatedResponse } from 'src/common/interfaces/pagination.interface';

@Injectable()
export class PostCommentService {
  constructor(private readonly prismaService: PrismaService) {}

  async getComments(postId: string, req: Request, pagination: PaginationQuery) {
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
        visibility: true,
        status: true,
        authorId: true,
      },
    });

    if (!post) throw new BadRequestException('Post not found.');

    if (
      post.visibility === PostVisibility.PRIVATE &&
      post.authorId !== userId
    ) {
      throw new BadRequestException('Post is private.');
    }

    if (
      post.visibility === PostVisibility.CONNECTIONS &&
      post.authorId !== userId
    ) {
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
          'Only connections can view comments on this post.',
        );
      }
    }

    const limit = Math.min(Math.max(Number(pagination.limit) || 10, 1), 50);
    const page = Math.max(Number(pagination.page) || 1, 1);
    const skip = (page - 1) * limit;

    const where: Prisma.PostCommentWhereInput = {
      postId,
      parentId: null,
    };

    const [comments, totalComments] = await Promise.all([
      this.prismaService.postComment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              username: true,
              isVerified: true,
              avatar: true,
            },
          },
          replies: {
            orderBy: {
              createdAt: 'asc',
            },
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  username: true,
                  isVerified: true,
                  avatar: true,
                },
              },
            },
          },
        },
      }),
      this.prismaService.postComment.count({ where }),
    ]);

    const data: PaginatedResponse<PostComment[], 'comments'> = {
      comments,
      meta: {
        limit,
        page,
        total: totalComments,
        totalPages: Math.ceil(totalComments / limit),
      },
    };

    return {
      success: true,
      message: 'Comments fetched successfully.',
      data,
    };
  }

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

    if (
      post.commentPermission === PostCommentPermission.CONNECTIONS &&
      post.authorId !== userId
    ) {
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

  async deleteComment(postId: string, commentId: string, req: Request) {
    const userId = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId || !commentId)
      throw new BadRequestException('Post ID and Comment ID are required.');

    const post = await this.prismaService.post.findUnique({
      where: {
        id: postId,
        status: PostStatus.PUBLISHED,
      },
      select: {
        id: true,
        authorId: true,
      },
    });

    if (!post) throw new NotFoundException('Post not found.');

    const comment = await this.prismaService.postComment.findUnique({
      where: {
        id: commentId,
        postId,
      },
      select: {
        id: true,
        authorId: true,
      },
    });

    if (!comment) throw new NotFoundException('Comment not found.');

    if (comment.authorId !== userId) {
      throw new ForbiddenException('Only the author can delete their comment.');
    }

    await Promise.all([
      this.prismaService.postComment.delete({
        where: {
          id: commentId,
          postId,
        },
      }),
      this.prismaService.postComment.deleteMany({
        where: {
          postId,
          parentId: commentId,
        },
      }),
    ]);

    return {
      success: true,
      message: 'Comment deleted successfully.',
    };
  }
}
