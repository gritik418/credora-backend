import { Module } from '@nestjs/common';
import { PostReactionController } from './post-reaction.controller';
import { PostReactionService } from './post-reaction.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PostReactionController],
  providers: [PostReactionService],
})
export class PostReactionModule {}
