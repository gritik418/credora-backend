import { Module } from '@nestjs/common';
import { PostReactionController } from './post-reaction.controller';
import { PostReactionService } from './post-reaction.service';

@Module({
  controllers: [PostReactionController],
  providers: [PostReactionService]
})
export class PostReactionModule {}
