import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PostReactionService } from './post-reaction.service';
import AddPostReactionDto from './dto/add-post-reaction.dto';
import { Request } from 'express';
import { AuthGuard } from 'src/common/guards/auth/auth.guard';

@Controller('post-reaction')
@UseGuards(AuthGuard)
export class PostReactionController {
  constructor(private readonly postReactionService: PostReactionService) {}

  @HttpCode(HttpStatus.OK)
  @Post('/:postId')
  addReaction(
    @Param('postId') postId: string,
    @Body() data: AddPostReactionDto,
    @Req() req: Request,
  ) {
    return this.postReactionService.addReaction(postId, data, req);
  }

  @HttpCode(HttpStatus.OK)
  @Delete('/:postId')
  removeReaction(@Param('postId') postId: string, @Req() req: Request) {
    return this.postReactionService.removeReaction(postId, req);
  }
}
