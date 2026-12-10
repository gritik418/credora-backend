import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  OrganizationWhereInput,
  UserWhereInput,
} from 'generated/prisma/models';
import { PaginatedResponse } from 'src/common/interfaces/pagination.interface';
import { PrismaService } from 'src/database/prisma.service';
import {
  DiscoveredConnection,
  DiscoveredPersonDto,
  DiscoverRequestDto,
} from './interfaces/discover.interface';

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

    const userConnections = await this.prismaService.connection.findMany({
      where: {
        OR: [
          {
            userOneId: userId,
          },
          {
            userTwoId: userId,
          },
        ],
      },
      select: {
        userOneId: true,
        userTwoId: true,
      },
    });

    const userConnectionIds = new Set<string>();

    userConnections.forEach((connection) => {
      if (connection.userOneId !== userId) {
        userConnectionIds.add(connection.userOneId);
      }
      if (connection.userTwoId !== userId) {
        userConnectionIds.add(connection.userTwoId);
      }
    });

    let whereClause: UserWhereInput = searchQuery
      ? {
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { email: { contains: searchQuery, mode: 'insensitive' } },
            { username: { contains: searchQuery, mode: 'insensitive' } },
          ],
          isEmailVerified: true,
          isActive: true,
          NOT: {
            id: userId,
          },
        }
      : {
          isEmailVerified: true,
          isActive: true,
          NOT: {
            id: userId,
          },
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
          isVerified: true,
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
          connectionsAsUserOne: {
            include: {
              userTwo: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatar: true,
                  username: true,
                  isVerified: true,
                },
              },
            },
          },
          connectionsAsUserTwo: {
            include: {
              userOne: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  avatar: true,
                  username: true,
                  isVerified: true,
                },
              },
            },
          },
        },
      }),
      this.prismaService.user.count({ where: whereClause }),
    ]);

    const discoveredPeople: DiscoveredPersonDto[] = people.map((person) => {
      const connectionIds = new Map<string, DiscoveredConnection>();

      person.connectionsAsUserOne.map((connection) =>
        connectionIds.set(connection.userTwoId, {
          ...connection.userTwo,
          avatar: connection.userTwo.avatar ?? '',
        }),
      );

      person.connectionsAsUserTwo.map((connection) =>
        connectionIds.set(connection.userOneId, {
          ...connection.userOne,
          avatar: connection.userOne.avatar ?? '',
        }),
      );

      const mutualConnections: DiscoveredConnection[] = [];

      connectionIds.forEach((connection) => {
        if (userConnectionIds.has(connection.id)) {
          mutualConnections.push(connection);
        }
      });

      return {
        id: person.id,
        name: person.name,
        username: person.username,
        headline: person.profile?.headline ?? '',
        location: {
          city: person.profile?.city ?? '',
          state: person.profile?.state ?? '',
          country: person.profile?.country ?? '',
        },
        avatar: person.avatar ?? '',
        initials: person.name
          .split(' ')
          .map((name) => name[0])
          .join(''),
        skills: person.profile?.skills ?? [],
        mutualConnections: mutualConnections,
        isVerified: person.isVerified,
      };
    });

    const data: PaginatedResponse<typeof discoveredPeople, 'people'> = {
      people: discoveredPeople,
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
