import z from 'zod';

export enum DiscoverPostsType {
  ALL = 'ALL',
  POSTS = 'POSTS',
  PROJECTS = 'PROJECTS',
  HASHTAGS = 'HASHTAGS',
  ACHIEVEMENTS = 'ACHIEVEMENTS',
}

const DiscoverPostsQuerySchema = z.object({
  search: z.string().optional(),
  type: z
    .enum([
      DiscoverPostsType.ALL,
      DiscoverPostsType.POSTS,
      DiscoverPostsType.PROJECTS,
      DiscoverPostsType.HASHTAGS,
      DiscoverPostsType.ACHIEVEMENTS,
    ])
    .default(DiscoverPostsType.ALL),
});

export default DiscoverPostsQuerySchema;
