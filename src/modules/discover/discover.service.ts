import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import {
  OrganizationWhereInput,
  UserWhereInput,
} from 'generated/prisma/models';
import { PaginationQuery } from 'src/common/schemas/pagination.schema';
import { PrismaService } from 'src/database/prisma.service';
import { DiscoverQuery } from './interfaces/discover.interface';

@Injectable()
export class DiscoverService {
  constructor(private readonly prismaService: PrismaService) {}

  async discover(
    searchQuery: string,
    pagination: PaginationQuery,
    req: Request,
  ) {
    const userId: string = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const [companies, people] = await Promise.all([
      this.discoverCompanies({ pagination, searchQuery }),
      this.discoverPeople({ pagination, searchQuery }),
    ]);

    // const data: PaginatedResponse<Task[], 'tasks'> = {
    //   tasks,
    //   meta: {
    //     limit,
    //     page,
    //     total: totalTasks,
    //     totalPages: Math.ceil(totalTasks / limit),
    //   },
    // };

    return {
      success: true,
      message: 'Discovered results successfully.',
      data: {
        companies,
        people,
      },
    };
  }

  private async discoverCompanies({
    pagination,
    searchQuery,
    filter,
    sortBy,
    sortOrder,
  }: DiscoverQuery) {
    const limit: number = Number(pagination.limit ?? 10);
    const page: number = Number(pagination.page ?? 1);
    const skip: number = Number((page - 1) * limit);

    let whereClause: OrganizationWhereInput = {
      OR: [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { description: { contains: searchQuery, mode: 'insensitive' } },
        { city: { contains: searchQuery, mode: 'insensitive' } },
        { state: { contains: searchQuery, mode: 'insensitive' } },
        { country: { contains: searchQuery, mode: 'insensitive' } },
      ],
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

    const companies = await this.prismaService.organization.findMany({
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
    });

    return companies;
  }

  private async discoverPeople({
    pagination,
    searchQuery,
    filter,
    sortBy,
    sortOrder,
  }: DiscoverQuery) {
    const limit: number = Number(pagination.limit ?? 10);
    const page: number = Number(pagination.page ?? 1);
    const skip: number = Number((page - 1) * limit);

    let whereClause: UserWhereInput = {
      OR: [
        { name: { contains: searchQuery, mode: 'insensitive' } },
        { email: { contains: searchQuery, mode: 'insensitive' } },
        { username: { contains: searchQuery, mode: 'insensitive' } },
      ],
      isEmailVerified: true,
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

    const people = await this.prismaService.user.findMany({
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
    });

    return people;
  }
}
