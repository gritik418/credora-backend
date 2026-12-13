import {
  PostCommentPermission,
  PostMediaType,
  PostStatus,
  PostType,
  PostVisibility,
} from 'generated/prisma/enums';
import { z } from 'zod';

const optionalText = z
  .string()
  .trim()
  .max(2000, 'This field cannot exceed 2,000 characters.')
  .optional()
  .nullable();

const optionalUrl = z
  .union([z.literal(''), z.string().trim().url('Please enter a valid URL.')])
  .optional()
  .nullable();

const optionalDate = z
  .union([
    z.literal(''),
    z.iso.date('Please enter a valid date in YYYY-MM-DD format.'),
  ])
  .optional()
  .transform((value) => value || undefined);

const stringArray = (field: string) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, `${field} cannot contain empty values.`)
        .max(200, `${field} items cannot exceed 200 characters.`),
      { error: `Please provide a valid ${field.toLowerCase()} list.` },
    )
    .max(30, `You can add a maximum of 30 ${field.toLowerCase()}.`)
    .default([]);

export const PostMediaSchema = z.object({
  type: z.enum(PostMediaType, {
    error: 'Please select a valid media type.',
  }),

  url: z.url('Please provide a valid media URL.'),

  publicId: optionalText,
  fileName: optionalText,

  fileSize: z
    .number({
      error: 'File size must be a valid number.',
    })
    .int('File size must be a whole number.')
    .positive('File size must be greater than zero.')
    .max(25 * 1024 * 1024, 'File size cannot exceed 25 MB.')
    .optional()
    .nullable(),

  position: z
    .number()
    .int('Media position must be a whole number.')
    .min(0, 'Media position cannot be negative.')
    .default(0),
});

export const PostProjectSchema = z.object({
  title: z
    .string({
      error: 'Project title is required.',
    })
    .trim()
    .min(1, 'Please enter a project title.')
    .max(100, 'Project title cannot exceed 100 characters.'),

  description: optionalText,

  category: optionalText,
  field: optionalText,
  role: optionalText,

  organizationName: optionalText,

  collaborators: stringArray('Collaborators'),

  objectives: optionalText,
  outcomes: optionalText,

  skills: stringArray('Skills'),
  tools: stringArray('Tools'),
  contributions: stringArray('Contributions'),

  startDate: optionalDate,
  endDate: optionalDate,

  isOngoing: z
    .boolean({
      error: 'Please specify whether this project is ongoing.',
    })
    .default(false),

  projectUrl: optionalUrl,
  repositoryUrl: optionalUrl,

  metadata: z.record(z.string(), z.unknown()).optional().nullable(),
});

export const PostAchievementSchema = z.object({
  title: z
    .string({
      error: 'Achievement title is required.',
    })
    .trim()
    .min(1, 'Please enter an achievement title.')
    .max(100, 'Achievement title cannot exceed 100 characters.'),

  description: optionalText,

  category: optionalText,
  issuer: optionalText,

  achievementDate: optionalDate,

  field: optionalText,

  metadata: z.record(z.string(), z.unknown()).optional().nullable(),

  credentialId: optionalText,
  credentialUrl: optionalUrl,
});

const CreatePostSchema = z
  .object({
    type: z.enum(PostType, {
      error: 'Please select a valid post type.',
    }),

    content: z
      .string()
      .trim()
      .max(5000, 'Post content cannot exceed 5,000 characters.')
      .optional()
      .nullable(),

    visibility: z
      .enum(PostVisibility, {
        error: 'Please select a valid visibility option.',
      })
      .default('PUBLIC'),

    commentPermission: z
      .enum(PostCommentPermission, {
        error: 'Please select a valid comment permission.',
      })
      .default('EVERYONE'),

    status: z
      .enum(PostStatus, {
        error: 'Please select a valid post status.',
      })
      .default('PUBLISHED'),

    project: PostProjectSchema.optional(),

    achievement: PostAchievementSchema.optional(),

    media: z
      .array(PostMediaSchema, {
        error: 'Please provide a valid media list.',
      })
      .max(10, 'You can attach a maximum of 10 files.')
      .default([]),

    hashtags: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Hashtags cannot be empty.')
          .max(50, 'Each hashtag cannot exceed 50 characters.'),
        { error: 'Please provide a valid hashtag list.' },
      )
      .max(30, 'You can add a maximum of 30 hashtags.')
      .default([]),
  })
  .superRefine((data, ctx) => {
    const isPublishing = data.status === 'PUBLISHED';

    if (data.type !== 'PROJECT' && data.project) {
      ctx.addIssue({
        code: 'custom',
        path: ['project'],
        message: 'Project details can only be included in a project post.',
      });
    }

    if (data.type !== 'ACHIEVEMENT' && data.achievement) {
      ctx.addIssue({
        code: 'custom',
        path: ['achievement'],
        message:
          'Achievement details can only be included in an achievement post.',
      });
    }

    if (!isPublishing) return;

    if (data.type === 'POST') {
      if (!data.content?.trim() && data.media.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['content'],
          message:
            'Please write something or attach at least one file before publishing.',
        });
      }
    }

    if (data.type === 'PROJECT' && data.project) {
      if (
        data.project.startDate &&
        data.project.endDate &&
        !data.project.isOngoing &&
        new Date(data.project.endDate) < new Date(data.project.startDate)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['project', 'endDate'],
          message: 'End date must be on or after the start date.',
        });
      }
    }

    if (data.type === 'ACHIEVEMENT' && !data.achievement) {
      ctx.addIssue({
        code: 'custom',
        path: ['achievement'],
        message: 'Please provide achievement details before publishing.',
      });
    }
  });

export default CreatePostSchema;
