import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { Project } from 'generated/prisma/client';
import { OrganizationMemberRole } from 'generated/prisma/enums';
import { PrismaService } from 'src/database/prisma.service';
import CreateOrganizationDto from './dto/create-organization.dto';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prismaService: PrismaService) {}

  async createOrganization(data: CreateOrganizationDto, req: Request) {
    const userId: string = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const user = await this.prismaService.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) throw new UnauthorizedException('Unauthorized.');

    const existingSlug = await this.prismaService.organization.findFirst({
      where: {
        slug: data.slug,
      },
    });

    if (existingSlug) {
      throw new ConflictException(
        'An organization with this slug already exists.',
      );
    }

    const organization = await this.prismaService.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          slug: data.slug,
          supportEmail: data.supportEmail,
          name: data.name,
          description: data.description,
          website: data.website,
          logo: data.logo,

          tagline: data.tagline,
          industry: data.industry,
          companySize: data.companySize,
          foundedYear: data.foundedYear,
          linkedinUrl: data.linkedinUrl,
          contactEmail: data.contactEmail,
          contactPhone: data.contactPhone,
          city: data.city,
          state: data.state,
          country: data.country,

          isPublic: data.isPublic,
          isActive: true,
        },
      });

      await tx.organizationMember.create({
        data: {
          userId: user.id,
          organizationId: organization.id,
          role: OrganizationMemberRole.OWNER,
          isActive: true,
          joinedAt: new Date(),
        },
      });

      await tx.user.update({
        where: {
          id: userId,
        },
        data: {
          selectedOrganizationId: organization.id,
        },
      });

      return organization;
    });

    return {
      success: true,
      message: 'Organization created successfully.',
      data: {
        organizationId: organization.id,
      },
    };
  }

  async getOrganizations(req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const memberships = await this.prismaService.organizationMember.findMany({
      where: {
        userId,
      },
      include: {
        organization: true,
      },
    });

    const organizations = memberships.map((membership) => ({
      ...membership.organization,
      role: membership.role,
      membershipId: membership.id,
      joinedAt: membership.joinedAt,
      isActive: membership.isActive,
    }));

    return {
      success: true,
      message: 'Organizations fetched successfully.',
      data: {
        organizations,
      },
    };
  }

  async getOrganizationBySlug(slug: string, req: Request) {
    const userId = req.user.id;

    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const organization = await this.prismaService.organization.findUnique({
      where: {
        slug,
      },
    });

    if (!organization) throw new NotFoundException('Organization not found.');

    const membership = await this.prismaService.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          organizationId: organization.id,
          userId,
        },
      },
    });

    if (!membership) throw new ForbiddenException('Access denied.');

    return {
      success: true,
      message: 'Organization fetched successfully.',
      data: {
        organization,
      },
    };
  }

  async getOrganizationProjects(organizationId: string, req: Request) {
    const userId = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const organizationMember =
      await this.prismaService.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            organizationId,
            userId,
          },
        },
      });

    if (!organizationMember)
      throw new ForbiddenException(
        'You are not authorized to view projects in this organization.',
      );

    if (!organizationMember.isActive)
      throw new ForbiddenException(
        'Your account is inactive. Please contact the organization admin to activate your account.',
      );

    const isOrgAdminOrOwner =
      organizationMember.role === OrganizationMemberRole.ADMIN ||
      organizationMember.role === OrganizationMemberRole.OWNER;

    let projects: Project[] = [];

    if (isOrgAdminOrOwner) {
      projects = await this.prismaService.project.findMany({
        where: {
          organizationId,
        },
        include: {
          workspace: {
            select: {
              id: true,
              name: true,
              slug: true,
              description: true,
              logo: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });
    } else {
      projects = await this.prismaService.project.findMany({
        where: {
          organizationId,
          members: {
            some: {
              userId,
            },
          },
        },
        include: {
          workspace: {
            select: {
              id: true,
              name: true,
              slug: true,
              description: true,
              logo: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });
    }

    return {
      success: true,
      message: 'Projects fetched successfully.',
      data: {
        projects,
      },
    };
  }

  async switchOrganization(organizationId: string, req: Request) {
    const userId = req.user.id;
    if (!userId) throw new UnauthorizedException('Unauthorized.');

    const organizationMember =
      await this.prismaService.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            organizationId,
            userId,
          },
        },
      });

    if (!organizationMember)
      throw new ForbiddenException(
        'You are not authorized to switch to this organization.',
      );

    if (!organizationMember.isActive)
      throw new ForbiddenException(
        'Your account is inactive. Please contact the organization admin to activate your account.',
      );

    const organization = await this.prismaService.organization.findUnique({
      where: {
        id: organizationId,
      },
    });

    if (!organization) throw new NotFoundException('Organization not found.');

    await this.prismaService.user.update({
      where: {
        id: userId,
      },
      data: {
        selectedOrganizationId: organizationId,
      },
    });

    return {
      success: true,
      message: 'Organization selected successfully.',
      data: {
        organization,
      },
    };
  }
}
