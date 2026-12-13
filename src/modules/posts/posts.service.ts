import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import {
  Post,
  PostStatus,
  PostType,
  PostVisibility,
  Prisma,
} from 'generated/prisma/browser';
import { PrismaService } from 'src/database/prisma.service';
import { CloudinaryFolders } from 'src/providers/cloudinary/cloudinary.constants';
import { CustomUploadResult } from 'src/providers/cloudinary/cloudinary.interface';
import { CloudinaryService } from 'src/providers/cloudinary/cloudinary.service';
import CreatePostDto from './dto/create-post.dto';
import { MediaFile, MediaType } from './types/post-media.types';
import { PaginationQuery } from 'src/common/schemas/pagination.schema';
import { PaginatedResponse } from 'src/common/interfaces/pagination.interface';

@Injectable()
export class PostsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async createPost(
    data: CreatePostDto,
    media: MediaFile[] | null,
    req: Request,
  ) {
    const userId = req.user.id;

    if (!userId) {
      throw new UnauthorizedException('Unauthorized.');
    }

    if (
      data.type === PostType.POST &&
      !media?.length &&
      !data.content?.trim()
    ) {
      throw new BadRequestException('Media or content is required.');
    }

    if (data.type === PostType.PROJECT && !data.project) {
      throw new BadRequestException('Project is required.');
    }

    if (data.type === PostType.ACHIEVEMENT && !data.achievement) {
      throw new BadRequestException('Achievement is required.');
    }

    const hashtags = await this.processHashtags(data.hashtags || []);
    const uploadedMedia = media?.length ? await this.uploadMedia(media) : [];

    const status = data.status ?? PostStatus.PUBLISHED;

    const createdPost = await this.prismaService.$transaction(async (tx) => {
      const post = await tx.post.create({
        data: {
          content: data.content ?? '',
          authorId: userId,
          commentPermission: data.commentPermission,
          visibility: data.visibility,
          status,
          publishedAt: status === PostStatus.PUBLISHED ? new Date() : null,
          type: data.type,
        },
      });

      if (data.type === PostType.PROJECT && data.project) {
        await tx.postProject.create({
          data: {
            postId: post.id,
            title: data.project.title,
            description: data.project.description,
            category: data.project.category,
            field: data.project.field,
            role: data.project.role,
            organizationName: data.project.organizationName,
            collaborators: data.project.collaborators,
            objectives: data.project.objectives,
            outcomes: data.project.outcomes,
            skills: data.project.skills,
            tools: data.project.tools,
            contributions: data.project.contributions,
            startDate: data.project.startDate
              ? new Date(data.project.startDate)
              : null,
            endDate: data.project.endDate
              ? new Date(data.project.endDate)
              : null,
            isOngoing: data.project.isOngoing,
            projectUrl: data.project.projectUrl,
            repositoryUrl: data.project.repositoryUrl,
            metadata: data.project.metadata
              ? (data.project.metadata as Prisma.InputJsonValue)
              : undefined,
          },
        });
      }

      if (data.type === PostType.ACHIEVEMENT && data.achievement) {
        await tx.postAchievement.create({
          data: {
            postId: post.id,
            title: data.achievement.title,
            description: data.achievement.description,
            category: data.achievement.category,
            issuer: data.achievement.issuer,
            achievementDate: data.achievement.achievementDate
              ? new Date(data.achievement.achievementDate)
              : null,
            field: data.achievement.field,
            metadata: data.achievement.metadata
              ? (data.achievement.metadata as Prisma.InputJsonValue)
              : undefined,
            credentialId: data.achievement.credentialId,
            credentialUrl: data.achievement.credentialUrl,
          },
        });
      }

      if (hashtags.length) {
        await tx.postHashtag.createMany({
          data: hashtags.map((hashtag) => ({
            postId: post.id,
            hashtagId: hashtag.id,
          })),
          skipDuplicates: true,
        });
      }

      if (uploadedMedia.length) {
        await tx.postMedia.createMany({
          data: uploadedMedia.map((uploaded, index) => ({
            postId: post.id,
            type: uploaded.mediaFile.mediaType,
            url: uploaded.secure_url,
            fileName: uploaded.mediaFile.originalname,
            fileSize: uploaded.mediaFile.size,
            position: index,
            publicId: uploaded.public_id,
          })),
        });
      }

      return tx.post.findUniqueOrThrow({
        where: { id: post.id },
        include: {
          project: true,
          achievement: true,
          media: true,
          hashtags: {
            include: {
              hashtag: true,
            },
          },
        },
      });
    });

    return {
      success: true,
      message: 'Post created successfully.',
      data: {
        post: createdPost,
      },
    };
  }

  async getPublicPosts(req: Request, pagination: PaginationQuery) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const limit: number = Number(pagination.limit ?? 10);
    const page: number = Number(pagination.page ?? 1);
    const skip: number = Number((page - 1) * limit);

    const where = {
      status: PostStatus.PUBLISHED,
      OR: [
        { visibility: PostVisibility.PUBLIC },
        {
          authorId: userId,
        },
        {
          author: {
            connectionsAsUserOne: {
              some: {
                userTwoId: userId,
              },
            },
            connectionsAsUserTwo: {
              some: {
                userOneId: userId,
              },
            },
          },
        },
      ],
    };

    const [posts, totalPosts] = await Promise.all([
      this.prismaService.post.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
              isActive: true,
              isVerified: true,
            },
          },
          media: true,
          comments: true,
          hashtags: {
            include: {
              hashtag: true,
            },
          },
          achievement: true,
          project: true,
          reactions: true,
        },
        orderBy: {
          publishedAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prismaService.post.count({ where }),
    ]);

    const data: PaginatedResponse<Post[], 'posts'> = {
      posts,
      meta: {
        limit,
        page,
        total: totalPosts,
        totalPages: Math.ceil(totalPosts / limit),
      },
    };

    return {
      success: true,
      message: 'Public posts fetched successfully.',
      data,
    };
  }

  async getTrendingHashtags(req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const hashtags = await this.prismaService.postHashtag.groupBy({
      by: ['hashtagId'],
      _count: {
        hashtagId: true,
      },
      orderBy: {
        _count: {
          hashtagId: 'desc',
        },
      },
      take: 5,
    });

    const trendingHashtags = await this.prismaService.hashtag.findMany({
      where: {
        id: {
          in: hashtags.map((hashtag) => hashtag.hashtagId),
        },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        _count: {
          select: {
            posts: true,
          },
        },
      },
      orderBy: {
        posts: {
          _count: 'desc',
        },
      },
    });

    return {
      success: true,
      message: 'Trending hashtags fetched successfully.',
      data: {
        trendingHashtags,
      },
    };
  }

  private async processHashtags(hashtags: string[]) {
    if (!hashtags || !hashtags.length) return [];

    const normalizedHashtags = hashtags.map((tag) => tag.toLowerCase().trim());

    const existingHashtags = await this.prismaService.hashtag.findMany({
      where: { slug: { in: normalizedHashtags } },
    });

    const newHashtags = hashtags.filter(
      (tag) =>
        !existingHashtags.some((ht) => ht.slug === tag.trim().toLowerCase()),
    );

    const createdHashtags = await this.createHashtags(newHashtags);

    return [...existingHashtags, ...createdHashtags];
  }

  private async createHashtags(hashtags: string[]) {
    if (!hashtags || !hashtags.length) return [];

    const batchPayload = await this.prismaService.hashtag.createMany({
      data: hashtags.map((tag) => ({
        name: tag,
        slug: tag.toLowerCase(),
      })),
      skipDuplicates: true,
    });

    if (batchPayload.count === 0) return [];

    const slugs = hashtags.map((tag) => tag.toLowerCase().trim());

    const createdHashtags = await this.prismaService.hashtag.findMany({
      where: { slug: { in: slugs } },
    });

    return createdHashtags;
  }

  private async uploadMedia(media: MediaFile[]): Promise<CustomUploadResult[]> {
    if (!media || !media.length) return [];

    const uploadedMedia: CustomUploadResult[] = [];

    for (const mediaFile of media) {
      const folder = this.getFolderName(mediaFile.mediaType);

      if (!folder) continue;

      const postMedia = await this.cloudinaryService.uploadFile(
        mediaFile,
        folder,
      );

      uploadedMedia.push(postMedia);
    }

    return uploadedMedia;
  }

  private getFolderName(mediaType: MediaType) {
    switch (mediaType) {
      case MediaType.IMAGE:
        return CloudinaryFolders.POST_IMAGES;
      case MediaType.VIDEO:
        return CloudinaryFolders.POST_VIDEOS;
      case MediaType.DOCUMENT:
        return CloudinaryFolders.POST_DOCUMENTS;

      default:
        return null;
    }
  }
}
