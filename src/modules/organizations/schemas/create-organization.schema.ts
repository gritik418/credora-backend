import z from 'zod';

const optionalUrl = (message: string) =>
  z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.url({ message }).optional(),
  );

const optionalString = (maxLength: number, message: string) =>
  z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().trim().max(maxLength, { message }).optional(),
  );

const CreateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: 'Organization name is required.' })
    .max(50, {
      message: 'Organization name cannot exceed 50 characters.',
    }),

  supportEmail: z.email({
    message: 'Invalid support email address.',
  }),

  slug: z
    .string()
    .trim()
    .min(3, { message: 'Slug must be at least 3 characters long.' })
    .max(63, { message: 'Slug cannot exceed 63 characters.' })
    .regex(
      /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/,
      'Slug can only contain lowercase letters, numbers, and hyphens.',
    ),

  description: optionalString(
    1000,
    'Description cannot exceed 1000 characters.',
  ),

  tagline: optionalString(150, 'Tagline cannot exceed 150 characters.'),

  industry: optionalString(100, 'Industry cannot exceed 100 characters.'),

  companySize: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z
      .enum([
        '1-10',
        '11-50',
        '51-200',
        '201-500',
        '501-1000',
        '1001-5000',
        '5001-10000',
        '10000+',
      ])
      .optional(),
  ),

  foundedYear: z.preprocess(
    (value) =>
      value === '' || value === undefined ? undefined : Number(value),
    z
      .number()
      .int()
      .min(1800, { message: 'Founded year must be 1800 or later.' })
      .max(new Date().getFullYear(), {
        message: 'Founded year cannot be in the future.',
      })
      .optional(),
  ),

  website: optionalUrl('Website URL must be a valid URL.'),

  linkedinUrl: optionalUrl('LinkedIn URL must be a valid URL.'),

  contactEmail: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.email({ message: 'Invalid contact email address.' }).optional(),
  ),

  contactPhone: optionalString(
    20,
    'Contact phone cannot exceed 20 characters.',
  ),

  logo: optionalUrl('Logo must be a valid URL.'),

  city: optionalString(100, 'City cannot exceed 100 characters.'),

  state: optionalString(100, 'State cannot exceed 100 characters.'),

  country: optionalString(100, 'Country cannot exceed 100 characters.'),

  isPublic: z.boolean().default(true),
});

export default CreateOrganizationSchema;
