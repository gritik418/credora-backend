import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import {
  Post,
  PostReactionType,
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
import DiscoverPostsQueryDto from './dto/discover-posts-query.dto';
import { DiscoverPostsType } from './schemas/discover-posts-query.schema';
import UpdatePostVisibilityDto from './dto/update-post-visibility.dto';
import UpdateCommentPermissionDto from './dto/update-comment-permission.dto';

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
          visibility: PostVisibility.PRIVATE,
          authorId: userId,
        },
        {
          visibility: PostVisibility.CONNECTIONS,
          author: {
            OR: [
              {
                connectionsAsUserOne: {
                  some: {
                    userTwoId: userId,
                  },
                },
              },
              {
                connectionsAsUserTwo: {
                  some: {
                    userOneId: userId,
                  },
                },
              },
              {
                id: userId,
              },
            ],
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
          media: {
            orderBy: {
              position: 'asc',
            },
          },
          hashtags: {
            include: {
              hashtag: true,
            },
          },
          achievement: true,
          project: true,
          _count: {
            select: {
              reactions: true,
              comments: true,
            },
          },
          reactions: {
            select: {
              type: true,
              id: true,
              userId: true,
            },
          },
        },
        orderBy: {
          publishedAt: 'desc',
        },
        skip,
        take: limit,
      }),
      this.prismaService.post.count({ where }),
    ]);

    const updatedPosts = posts.map((post) => {
      return {
        ...post,
        reactions: {
          [PostReactionType.LIKE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.LIKE,
          ).length,

          [PostReactionType.INSIGHTFUL]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.INSIGHTFUL,
          ).length,

          [PostReactionType.CELEBRATE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.CELEBRATE,
          ).length,

          [PostReactionType.SUPPORT]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.SUPPORT,
          ).length,
        },
        userReaction: post.reactions.find((reaction) => {
          return reaction.userId === userId;
        }),
      };
    });

    const data: PaginatedResponse<Post[], 'posts'> = {
      posts: updatedPosts,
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
      take: 8,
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

  async discoverPosts(
    query: DiscoverPostsQueryDto,
    req: Request,
    pagination: PaginationQuery,
  ) {
    const userId = req.user.id;

    if (!userId) {
      throw new UnauthorizedException('Unauthorized.');
    }

    const limit = Math.min(Math.max(Number(pagination.limit) || 10, 1), 50);
    const page = Math.max(Number(pagination.page) || 1, 1);
    const skip = (page - 1) * limit;

    const search = query.search?.trim();
    const hashtagSearch = search?.replace(/^#+/, '');

    const visibilityWhere: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      OR: [
        { visibility: PostVisibility.PUBLIC },
        {
          visibility: PostVisibility.PRIVATE,
          authorId: userId,
        },
        {
          visibility: PostVisibility.CONNECTIONS,
          author: {
            OR: [
              {
                connectionsAsUserOne: {
                  some: {
                    userTwoId: userId,
                  },
                },
              },
              {
                connectionsAsUserTwo: {
                  some: {
                    userOneId: userId,
                  },
                },
              },
              {
                id: userId,
              },
            ],
          },
        },
      ],
    };

    const hashtagFilter: Prisma.PostWhereInput = {
      hashtags: {
        some: {
          hashtag: {
            OR: [
              {
                name: {
                  contains: hashtagSearch,
                  mode: 'insensitive',
                },
              },
              {
                slug: {
                  contains: hashtagSearch,
                  mode: 'insensitive',
                },
              },
            ],
          },
        },
      },
    };

    const searchConditions: Prisma.PostWhereInput[] = [];

    if (search) {
      switch (query.type) {
        case DiscoverPostsType.POSTS: {
          searchConditions.push({
            OR: [
              {
                content: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              hashtagFilter,
            ],
          });
          break;
        }

        case DiscoverPostsType.PROJECTS: {
          searchConditions.push({
            type: PostType.PROJECT,
            project: {
              is: {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { description: { contains: search, mode: 'insensitive' } },
                  { category: { contains: search, mode: 'insensitive' } },
                  { field: { contains: search, mode: 'insensitive' } },
                  { role: { contains: search, mode: 'insensitive' } },
                  {
                    organizationName: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                  { skills: { has: search } },
                  { tools: { has: search } },
                  { collaborators: { has: search } },
                  { contributions: { has: search } },
                  { objectives: { contains: search, mode: 'insensitive' } },
                  { outcomes: { contains: search, mode: 'insensitive' } },
                  { projectUrl: { contains: search, mode: 'insensitive' } },
                  { repositoryUrl: { contains: search, mode: 'insensitive' } },
                ],
              },
            },
          });
          break;
        }

        case DiscoverPostsType.ACHIEVEMENTS: {
          searchConditions.push({
            type: PostType.ACHIEVEMENT,
            achievement: {
              is: {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { description: { contains: search, mode: 'insensitive' } },
                  { category: { contains: search, mode: 'insensitive' } },
                  { issuer: { contains: search, mode: 'insensitive' } },
                  { field: { contains: search, mode: 'insensitive' } },
                  {
                    credentialId: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                  {
                    credentialUrl: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                ],
              },
            },
          });
          break;
        }

        case DiscoverPostsType.HASHTAGS: {
          if (hashtagSearch) {
            searchConditions.push(hashtagFilter);
          } else {
            searchConditions.push({
              hashtags: { some: {} },
            });
          }
          break;
        }

        case DiscoverPostsType.ALL:

        default: {
          searchConditions.push({
            OR: [
              {
                content: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                type: PostType.PROJECT,
                project: {
                  is: {
                    OR: [
                      { title: { contains: search, mode: 'insensitive' } },
                      {
                        description: { contains: search, mode: 'insensitive' },
                      },
                      { category: { contains: search, mode: 'insensitive' } },
                      { field: { contains: search, mode: 'insensitive' } },
                      { role: { contains: search, mode: 'insensitive' } },
                      {
                        organizationName: {
                          contains: search,
                          mode: 'insensitive',
                        },
                      },
                      { skills: { has: search } },
                      { tools: { has: search } },
                      { collaborators: { has: search } },
                      { contributions: { has: search } },
                      { objectives: { contains: search, mode: 'insensitive' } },
                      { outcomes: { contains: search, mode: 'insensitive' } },
                      { projectUrl: { contains: search, mode: 'insensitive' } },
                      {
                        repositoryUrl: {
                          contains: search,
                          mode: 'insensitive',
                        },
                      },
                    ],
                  },
                },
              },
              {
                type: PostType.ACHIEVEMENT,
                achievement: {
                  is: {
                    OR: [
                      { title: { contains: search, mode: 'insensitive' } },
                      {
                        description: { contains: search, mode: 'insensitive' },
                      },
                      { category: { contains: search, mode: 'insensitive' } },
                      { issuer: { contains: search, mode: 'insensitive' } },
                      { field: { contains: search, mode: 'insensitive' } },
                      {
                        credentialId: {
                          contains: search,
                          mode: 'insensitive',
                        },
                      },
                      {
                        credentialUrl: {
                          contains: search,
                          mode: 'insensitive',
                        },
                      },
                    ],
                  },
                },
              },
              ...(hashtagSearch ? [hashtagFilter] : []),
            ],
          });
          break;
        }
      }
    } else {
      switch (query.type) {
        case DiscoverPostsType.POSTS:
          searchConditions.push({ type: PostType.POST });
          break;

        case DiscoverPostsType.PROJECTS:
          searchConditions.push({ type: PostType.PROJECT });
          break;

        case DiscoverPostsType.ACHIEVEMENTS:
          searchConditions.push({ type: PostType.ACHIEVEMENT });
          break;

        case DiscoverPostsType.HASHTAGS:
          searchConditions.push({
            hashtags: { some: {} },
          });
          break;

        case DiscoverPostsType.ALL:
        default:
          break;
      }
    }

    const where: Prisma.PostWhereInput = {
      AND: [visibilityWhere, ...searchConditions],
    };

    const [posts, totalPosts] = await Promise.all([
      this.prismaService.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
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
          project: true,
          achievement: true,
          media: {
            orderBy: { position: 'asc' },
          },
          hashtags: {
            include: {
              hashtag: true,
            },
          },
          _count: {
            select: {
              reactions: true,
              comments: true,
            },
          },
          reactions: {
            select: {
              id: true,
              type: true,
              userId: true,
            },
          },
        },
      }),

      this.prismaService.post.count({ where }),
    ]);

    const updatedPosts = posts.map((post) => {
      return {
        ...post,
        reactions: {
          [PostReactionType.LIKE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.LIKE,
          ).length,

          [PostReactionType.INSIGHTFUL]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.INSIGHTFUL,
          ).length,

          [PostReactionType.CELEBRATE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.CELEBRATE,
          ).length,

          [PostReactionType.SUPPORT]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.SUPPORT,
          ).length,
        },
        userReaction: post.reactions.find((reaction) => {
          return reaction.userId === userId;
        }),
      };
    });

    const data: PaginatedResponse<Post[], 'posts'> = {
      posts: updatedPosts,
      meta: {
        limit,
        page,
        total: totalPosts,
        totalPages: Math.ceil(totalPosts / limit),
      },
    };

    return {
      success: true,
      message: 'Posts fetched successfully',
      data,
    };
  }

  async getNetworkPosts(req: Request, pagination: PaginationQuery) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const limit = Math.min(Math.max(Number(pagination.limit) || 10, 1), 50);
    const page = Math.max(Number(pagination.page) || 1, 1);
    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      visibility: { in: [PostVisibility.PUBLIC, PostVisibility.CONNECTIONS] },
      OR: [
        {
          author: {
            OR: [
              {
                connectionsAsUserOne: {
                  some: {
                    userTwoId: userId,
                  },
                },
              },
              {
                connectionsAsUserTwo: {
                  some: {
                    userOneId: userId,
                  },
                },
              },
            ],
          },
        },
      ],
    };

    const [posts, totalPosts] = await Promise.all([
      this.prismaService.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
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
          project: true,
          achievement: true,
          media: {
            orderBy: { position: 'asc' },
          },
          hashtags: {
            include: {
              hashtag: true,
            },
          },
          _count: {
            select: {
              reactions: true,
              comments: true,
            },
          },
          reactions: {
            select: {
              id: true,
              type: true,
              userId: true,
            },
          },
        },
      }),
      this.prismaService.post.count({ where }),
    ]);

    const updatedPosts = posts.map((post) => {
      return {
        ...post,
        reactions: {
          [PostReactionType.LIKE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.LIKE,
          ).length,

          [PostReactionType.INSIGHTFUL]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.INSIGHTFUL,
          ).length,

          [PostReactionType.CELEBRATE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.CELEBRATE,
          ).length,

          [PostReactionType.SUPPORT]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.SUPPORT,
          ).length,
        },
        userReaction: post.reactions.find((reaction) => {
          return reaction.userId === userId;
        }),
      };
    });

    const data: PaginatedResponse<Post[], 'posts'> = {
      posts: updatedPosts,
      meta: {
        limit,
        page,
        total: totalPosts,
        totalPages: Math.ceil(totalPosts / limit),
      },
    };

    return {
      success: true,
      message: 'Posts fetched successfully',
      data,
    };
  }

  async getPostById(postId: string, req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const where: Prisma.PostWhereUniqueInput = {
      id: postId,
      status: PostStatus.PUBLISHED,
      OR: [
        { visibility: PostVisibility.PUBLIC },
        {
          visibility: PostVisibility.PRIVATE,
          authorId: userId,
        },
        {
          visibility: PostVisibility.CONNECTIONS,
          author: {
            OR: [
              {
                connectionsAsUserOne: {
                  some: {
                    userTwoId: userId,
                  },
                },
              },
              {
                connectionsAsUserTwo: {
                  some: {
                    userOneId: userId,
                  },
                },
              },
              {
                id: userId,
              },
            ],
          },
        },
      ],
    };

    const post = await this.prismaService.post.findUnique({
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
        project: true,
        achievement: true,
        media: {
          orderBy: { position: 'asc' },
        },
        hashtags: {
          include: {
            hashtag: true,
          },
        },
        _count: {
          select: {
            reactions: true,
            comments: true,
          },
        },
        reactions: {
          select: {
            id: true,
            type: true,
            userId: true,
          },
        },
      },
    });

    if (!post) throw new NotFoundException('Post not found.');

    const updatedPost = {
      ...post,
      reactions: {
        [PostReactionType.LIKE]: post.reactions.filter(
          (reaction) => reaction.type === PostReactionType.LIKE,
        ).length,

        [PostReactionType.INSIGHTFUL]: post.reactions.filter(
          (reaction) => reaction.type === PostReactionType.INSIGHTFUL,
        ).length,

        [PostReactionType.CELEBRATE]: post.reactions.filter(
          (reaction) => reaction.type === PostReactionType.CELEBRATE,
        ).length,

        [PostReactionType.SUPPORT]: post.reactions.filter(
          (reaction) => reaction.type === PostReactionType.SUPPORT,
        ).length,
      },
      userReaction: post.reactions.find((reaction) => {
        return reaction.userId === userId;
      }),
    };

    return {
      success: true,
      message: 'Post fetched successfully',
      data: { post: updatedPost },
    };
  }

  async deletePost(postId: string, req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException('Post not found.');

    if (post.authorId !== userId)
      throw new UnauthorizedException('Unauthorized.');

    await Promise.all([
      this.prismaService.post.delete({ where: { id: postId } }),
      this.prismaService.postAchievement.deleteMany({ where: { postId } }),
      this.prismaService.postProject.deleteMany({ where: { postId } }),
      this.prismaService.postMedia.deleteMany({ where: { postId } }),
      this.prismaService.postReaction.deleteMany({ where: { postId } }),
      this.prismaService.postComment.deleteMany({ where: { postId } }),
      this.prismaService.postHashtag.deleteMany({ where: { postId } }),
    ]);

    return {
      success: true,
      message: 'Post deleted successfully',
    };
  }

  async movePostToTrash(postId: string, req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException('Post not found.');

    if (post.authorId !== userId)
      throw new UnauthorizedException('Unauthorized.');

    await this.prismaService.post.update({
      where: { id: postId },
      data: { status: PostStatus.DELETED },
    });

    return {
      success: true,
      message: 'Post moved to trash successfully.',
    };
  }

  async archivePost(postId: string, req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException('Post not found.');

    if (post.authorId !== userId)
      throw new UnauthorizedException('Unauthorized.');

    await this.prismaService.post.update({
      where: { id: postId },
      data: { status: PostStatus.ARCHIVED },
    });

    return {
      success: true,
      message: 'Post archived successfully',
    };
  }

  async getArchivedPosts(req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const posts = await this.prismaService.post.findMany({
      where: { authorId: userId, status: PostStatus.ARCHIVED },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            username: true,
            avatar: true,
            isVerified: true,
          },
        },
        project: true,
        achievement: true,
        media: {
          orderBy: { position: 'asc' },
        },
        hashtags: {
          include: {
            hashtag: true,
          },
        },
        _count: {
          select: {
            reactions: true,
            comments: true,
          },
        },
        reactions: {
          select: {
            id: true,
            type: true,
            userId: true,
          },
        },
      },
    });

    const updatedPosts = posts.map((post) => {
      return {
        ...post,
        reactions: {
          [PostReactionType.LIKE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.LIKE,
          ).length,

          [PostReactionType.INSIGHTFUL]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.INSIGHTFUL,
          ).length,

          [PostReactionType.CELEBRATE]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.CELEBRATE,
          ).length,

          [PostReactionType.SUPPORT]: post.reactions.filter(
            (reaction) => reaction.type === PostReactionType.SUPPORT,
          ).length,
        },
        userReaction: post.reactions.find((reaction) => {
          return reaction.userId === userId;
        }),
      };
    });

    return {
      success: true,
      message: 'Archived posts fetched successfully.',
      data: { posts: updatedPosts },
    };
  }

  async updatePostVisibility(
    postId: string,
    data: UpdatePostVisibilityDto,
    req: Request,
  ) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException('Post not found.');

    if (post.authorId !== userId)
      throw new UnauthorizedException('Unauthorized.');

    await this.prismaService.post.update({
      where: { id: postId },
      data: { visibility: data.visibility },
    });

    return {
      success: true,
      message: 'Post visibility updated successfully',
    };
  }

  async updateCommentPermission(
    postId: string,
    data: UpdateCommentPermissionDto,
    req: Request,
  ) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    if (!postId) throw new BadRequestException('Post ID is required.');

    const post = await this.prismaService.post.findUnique({
      where: { id: postId },
    });

    if (!post) throw new NotFoundException('Post not found.');

    if (post.authorId !== userId)
      throw new UnauthorizedException('Unauthorized.');

    await this.prismaService.post.update({
      where: { id: postId },
      data: { commentPermission: data.commentPermission },
    });

    return {
      success: true,
      message: 'Comment permission updated successfully.',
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
