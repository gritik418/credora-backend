import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/common/guards/auth/auth.guard';
import { ZodValidationPipe } from 'src/common/pipes/zod-validation/zod-validation.pipe';
import {
  PaginationQuery,
  PaginationSchema,
} from 'src/common/schemas/pagination.schema';
import { DiscoverService } from './discover.service';
import DiscoverRequestQueryDto from './dto/discover-request-query.dto';
import DiscoverRequestQuerySchema from './schemas/discover-request-query.schema';
import { Request } from 'express';

@Controller('discover')
@UseGuards(AuthGuard)
export class DiscoverController {
  constructor(private readonly discoverService: DiscoverService) {}

  @Get('organizations')
  @HttpCode(HttpStatus.OK)
  async discoverOrganizations(
    @Query(new ZodValidationPipe(PaginationSchema)) pagination: PaginationQuery,
    @Query(new ZodValidationPipe(DiscoverRequestQuerySchema))
    query: DiscoverRequestQueryDto,
    @Req() req: Request,
  ) {
    return this.discoverService.discoverOrganizations({
      pagination,
      req,
      filter: {
        city: query.city,
        country: query.country,
        state: query.state,
      },
      searchQuery: query.searchQuery,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });
  }

  @Get('people')
  @HttpCode(HttpStatus.OK)
  async discoverPeople(
    @Query(new ZodValidationPipe(PaginationSchema)) pagination: PaginationQuery,
    @Query(new ZodValidationPipe(DiscoverRequestQuerySchema))
    query: DiscoverRequestQueryDto,
    @Req() req: Request,
  ) {
    return this.discoverService.discoverPeople({
      pagination,
      req,
      filter: {
        city: query.city,
        country: query.country,
        state: query.state,
      },
      searchQuery: query.searchQuery,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });
  }
}
