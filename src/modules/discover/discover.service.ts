import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  OrganizationWhereInput,
  UserWhereInput,
} from 'generated/prisma/models';
import { PaginatedResponse } from 'src/common/interfaces/pagination.interface';
import { PrismaService } from 'src/database/prisma.service';
import { DiscoverRequestDto } from './interfaces/discover.interface';

@Injectable()
export class DiscoverService {
  constructor(private readonly prismaService: PrismaService) {}

  async discoverOrganizations({
    pagination,
    searchQuery,
    filter,
    sortBy,
    sortOrder,
    req,
  }: DiscoverRequestDto) {
    const userId: string = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const limit: number = Number(pagination.limit ?? 10);
    const page: number = Number(pagination.page ?? 1);
    const skip: number = Number((page - 1) * limit);

    let whereClause: OrganizationWhereInput = searchQuery
      ? {
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { description: { contains: searchQuery, mode: 'insensitive' } },
            { city: { contains: searchQuery, mode: 'insensitive' } },
            { state: { contains: searchQuery, mode: 'insensitive' } },
            { country: { contains: searchQuery, mode: 'insensitive' } },
          ],
          isActive: true,
        }
      : {
          isActive: true,
        };

    if (filter?.city) {
      whereClause.city = filter.city;
    }
    if (filter?.country) {
      whereClause.country = filter.country;
    }
    if (filter?.state) {
      whereClause.state = filter.state;
    }

    let orderByClause = {};

    if (sortBy && sortBy in ['name', 'createdAt', 'updatedAt']) {
      orderByClause[sortBy] = sortOrder ?? 'desc';
    } else {
      orderByClause = { name: sortOrder ?? 'desc' };
    }

    const [organizations, totalOrganizations] = await Promise.all([
      this.prismaService.organization.findMany({
        where: whereClause,
        take: limit,
        skip,
        orderBy: orderByClause,
        select: {
          id: true,
          name: true,
          description: true,
          city: true,
          state: true,
          country: true,
          isActive: true,
          logo: true,
          supportEmail: true,
          website: true,
          slug: true,
        },
      }),
      this.prismaService.organization.count({ where: whereClause }),
    ]);

    const data: PaginatedResponse<typeof organizations, 'organizations'> = {
      organizations,
      meta: {
        limit,
        page,
        total: totalOrganizations,
        totalPages: Math.ceil(totalOrganizations / limit),
      },
    };

    return {
      success: true,
      message: 'Discovered organizations successfully.',
      data,
    };
  }

  async discoverPeople({
    pagination,
    searchQuery,
    filter,
    sortBy,
    sortOrder,
    req,
  }: DiscoverRequestDto) {
    const userId: string = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const limit: number = Number(pagination.limit ?? 10);
    const page: number = Number(pagination.page ?? 1);
    const skip: number = Number((page - 1) * limit);

    let whereClause: UserWhereInput = searchQuery
      ? {
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { email: { contains: searchQuery, mode: 'insensitive' } },
            { username: { contains: searchQuery, mode: 'insensitive' } },
          ],
          isEmailVerified: true,
          isActive: true,
        }
      : {
          isEmailVerified: true,
          isActive: true,
        };

    if (filter?.city && whereClause.profile) {
      whereClause.profile.city = filter.city;
    }
    if (filter?.country && whereClause.profile) {
      whereClause.profile.country = filter.country;
    }
    if (filter?.state && whereClause.profile) {
      whereClause.profile.state = filter.state;
    }

    let orderByClause = {};

    if (sortBy && sortBy in ['name', 'createdAt', 'updatedAt']) {
      orderByClause[sortBy] = sortOrder ?? 'asc';
    } else {
      orderByClause = { name: sortOrder ?? 'asc' };
    }

    const [people, totalPeople] = await Promise.all([
      this.prismaService.user.findMany({
        where: whereClause,
        take: limit,
        skip,
        orderBy: orderByClause,
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          username: true,
          profile: {
            select: {
              bio: true,
              headline: true,
              city: true,
              state: true,
              country: true,
              skills: true,
              isOpenToWork: true,
              isOpenToCollaborate: true,
            },
          },
        },
      }),
      this.prismaService.user.count({ where: whereClause }),
    ]);

    const data: PaginatedResponse<typeof people, 'people'> = {
      people,
      meta: {
        limit,
        page,
        total: totalPeople,
        totalPages: Math.ceil(totalPeople / limit),
      },
    };

    return {
      success: true,
      message: 'Discovered people successfully.',
      data,
    };
  }
}
