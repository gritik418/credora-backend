import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import {
  PostReactionType,
  PostStatus,
  PostVisibility,
} from 'generated/prisma/enums';
import { PrismaService } from 'src/database/prisma.service';
import AddPostReactionDto from './dto/add-post-reaction.dto';

@Injectable()
export class PostReactionService {
  constructor(private readonly prismaService: PrismaService) {}

  async addReaction(postId: string, data: AddPostReactionDto, req: Request) {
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
          'Only connections can react on this post.',
        );
      }
    }

    const reaction = await this.prismaService.postReaction.upsert({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
      update: {
        type: data.type,
      },
      create: {
        userId,
        postId,
        type: data.type,
      },
    });

    return {
      success: true,
      message: 'Reaction added successfully.',
      data: { reaction },
    };
  }

  async removeReaction(postId: string, req: Request) {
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
          'Only connections can react on this post.',
        );
      }
    }

    const reaction = await this.prismaService.postReaction.delete({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
    });

    return {
      success: true,
      message: 'Reaction removed successfully.',
      data: { reaction },
    };
  }
}
