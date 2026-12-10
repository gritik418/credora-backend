import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import { PrismaClient, Skill } from '../generated/prisma/client';

const connectionString =
  'postgresql://postgres:credora_pass@localhost:5432/credora_db';

if (!connectionString) {
  throw new Error('DATABASE_URL is required to run the seeder.');
}

const parsedUrl = new URL(connectionString);

console.log('Database host:', parsedUrl.hostname);
console.log('Database port:', parsedUrl.port || '5432');
console.log('Database name:', parsedUrl.pathname.slice(1));

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
  }),
});

const MAIN_USER_EMAIL = 'gritik418@gmail.com';
const UNTOUCHED_USER_EMAIL = 'johndoe@gmail.com';

const ADMIN_USERNAME = 'credora_demo_admin';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@credora.test';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;

const TOTAL_EMPLOYEES = 199;
const TOTAL_POSTS = 450;

const firstNames = [
  'Aarav',
  'Aditi',
  'Aditya',
  'Ananya',
  'Arjun',
  'Diya',
  'Ishaan',
  'Kavya',
  'Krishna',
  'Meera',
  'Neha',
  'Nikhil',
  'Priya',
  'Rahul',
  'Riya',
  'Rohan',
  'Saanvi',
  'Sahil',
  'Shreya',
  'Varun',
  'Vikram',
  'Yash',
  'Simran',
  'Karan',
  'Ankit',
  'Isha',
  'Dev',
  'Pooja',
  'Manav',
  'Tanya',
];

const lastNames = [
  'Sharma',
  'Verma',
  'Gupta',
  'Singh',
  'Patel',
  'Kumar',
  'Malhotra',
  'Mehta',
  'Kapoor',
  'Joshi',
  'Yadav',
  'Reddy',
  'Shah',
  'Mishra',
  'Arora',
  'Bansal',
  'Saxena',
  'Chopra',
  'Saini',
  'Khanna',
];

const cities = [
  'Gurugram',
  'Delhi',
  'Noida',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Mumbai',
  'Chandigarh',
  'Jaipur',
  'Chennai',
];

const professions = [
  {
    profession: 'Software Developer',
    industry: 'IT',
    headline: 'Building reliable web applications',
    skills: ['javascript', 'typescript', 'react', 'nodejs'],
  },
  {
    profession: 'Frontend Developer',
    industry: 'IT',
    headline: 'Creating thoughtful digital experiences',
    skills: ['javascript', 'typescript', 'react', 'tailwind-css'],
  },
  {
    profession: 'Backend Developer',
    industry: 'IT',
    headline: 'Building scalable backend systems',
    skills: ['nodejs', 'nestjs', 'postgresql', 'redis'],
  },
  {
    profession: 'Full Stack Developer',
    industry: 'IT',
    headline: 'Turning ideas into full-stack products',
    skills: ['javascript', 'react', 'nodejs', 'mongodb'],
  },
  {
    profession: 'UI/UX Designer',
    industry: 'Design',
    headline: 'Designing intuitive user experiences',
    skills: ['figma', 'ui-design', 'ux-design', 'prototyping'],
  },
  {
    profession: 'Data Analyst',
    industry: 'Analytics',
    headline: 'Making data useful for better decisions',
    skills: ['python', 'sql', 'excel', 'data-analysis'],
  },
  {
    profession: 'AI Engineer',
    industry: 'Artificial Intelligence',
    headline: 'Exploring practical applications of AI',
    skills: ['python', 'machine-learning', 'llm', 'langchain'],
  },
  {
    profession: 'Product Manager',
    industry: 'Product',
    headline: 'Connecting user needs with product strategy',
    skills: ['product-management', 'analytics', 'communication'],
  },
  {
    profession: 'DevOps Engineer',
    industry: 'IT',
    headline: 'Improving deployment and infrastructure reliability',
    skills: ['docker', 'aws', 'linux', 'ci-cd'],
  },
  {
    profession: 'Mobile Developer',
    industry: 'IT',
    headline: 'Building useful mobile experiences',
    skills: ['javascript', 'react-native', 'typescript', 'git'],
  },
];

const institutions = [
  'Chandigarh University',
  'Kurukshetra University',
  'Delhi University',
  'Guru Gobind Singh Indraprastha University',
  'Lovely Professional University',
  'Amity University',
  'Panjab University',
  'Thapar Institute of Engineering and Technology',
  'National Institute of Technology Kurukshetra',
  'Chitkara University',
  'Maharishi Markandeshwar University',
  'Dr. A.P.J. Abdul Kalam Technical University',
];

const companies = [
  'TechNova Solutions',
  'PixelCraft Labs',
  'CloudBridge Technologies',
  'NextWave Digital',
  'Vertex Software',
  'InnovateX Labs',
  'BrightPath Systems',
  'Nexora Technologies',
  'BlueOrbit Solutions',
  'ScaleUp Digital',
  'CodeSphere Technologies',
  'QuantumStack Labs',
];

const skillDefinitions = [
  ['JavaScript', 'javascript'],
  ['TypeScript', 'typescript'],
  ['React', 'react'],
  ['Next.js', 'nextjs'],
  ['Node.js', 'nodejs'],
  ['NestJS', 'nestjs'],
  ['Express.js', 'expressjs'],
  ['Python', 'python'],
  ['Django', 'django'],
  ['PostgreSQL', 'postgresql'],
  ['MongoDB', 'mongodb'],
  ['MySQL', 'mysql'],
  ['Redis', 'redis'],
  ['Docker', 'docker'],
  ['AWS', 'aws'],
  ['Git', 'git'],
  ['Tailwind CSS', 'tailwind-css'],
  ['Figma', 'figma'],
  ['UI Design', 'ui-design'],
  ['UX Design', 'ux-design'],
  ['Prototyping', 'prototyping'],
  ['SQL', 'sql'],
  ['Excel', 'excel'],
  ['Data Analysis', 'data-analysis'],
  ['Machine Learning', 'machine-learning'],
  ['Large Language Models', 'llm'],
  ['LangChain', 'langchain'],
  ['React Native', 'react-native'],
  ['CI/CD', 'ci-cd'],
  ['Linux', 'linux'],
  ['Product Management', 'product-management'],
  ['Communication', 'communication'],
];

const hashtags = [
  'webdevelopment',
  'technology',
  'careergrowth',
  'softwareengineering',
  'productivity',
  'learning',
  'programming',
  'design',
  'artificialintelligence',
  'opensource',
  'networking',
  'buildinpublic',
];

const postTemplates = [
  (name: string, skill: string) =>
    `${name} has been putting ${skill} into practice through hands-on product work. One thing that made a difference was breaking the problem into smaller pieces, validating each step, and documenting the decisions for the team. What process helps you keep complex work manageable?`,
  (name: string, skill: string) =>
    `A lesson from working with ${skill}: a solution is only useful when the next person can understand and maintain it. Clear naming, small changes, and useful reviews often save more time than rushing to finish. — ${name}`,
  (name: string, skill: string) =>
    `${name} recently revisited some fundamentals in ${skill}. Instead of adding more tools, the focus was on understanding trade-offs, edge cases, and where the technology actually fits. Strong fundamentals make better engineering decisions.`,
  (name: string, skill: string) =>
    `Team update: this week the focus has been on improving a workflow involving ${skill}. The most valuable part was discussing alternatives early, getting feedback, and making the implementation easier to support. Good products are built through collaboration.`,
  (name: string, skill: string) =>
    `A practical reminder for anyone learning ${skill}: build something small, test it with realistic scenarios, and improve it based on what breaks. A finished, imperfect project teaches more than a folder of unfinished tutorials. — ${name}`,
  (name: string, skill: string) =>
    `${name} believes good engineering is a balance between delivery and long-term quality. While working with ${skill}, attention has gone into reliability, readable code, and making sure the solution addresses the actual user problem.`,
  (name: string, skill: string) =>
    `What is one engineering habit worth keeping? For ${name}, it is writing down why a decision was made. That context is especially useful when working across ${skill}, reviewing changes, or returning to a feature weeks later.`,
  (name: string, skill: string) =>
    `Career growth is rarely one big breakthrough. It is a series of small improvements: asking better questions, sharing feedback, learning from production issues, and getting more confident with tools like ${skill}. What has helped you grow recently?`,
];

const profileBios = [
  'I enjoy solving problems, learning new technologies, and collaborating with people who care about building useful products.',
  'Curious professional who values continuous learning, thoughtful collaboration, and turning ideas into practical solutions.',
  'Focused on developing strong fundamentals, sharing knowledge, and contributing to meaningful projects.',
  'I believe in learning by building, staying open to feedback, and improving a little every day.',
  'Interested in technology, product development, and finding simple solutions to complex problems.',
];

const getDeterministicUuid = (value: string) => {
  const chars = createHash('sha256')
    .update(value)
    .digest('hex')
    .slice(0, 32)
    .split('');

  chars[12] = '4';
  chars[16] = ((parseInt(chars[16], 16) & 3) | 8).toString(16);

  const hex = chars.join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
};

const getProfileForIndex = (index: number) =>
  professions[index % professions.length];

const getMockUser = (index: number) => {
  const firstName = firstNames[index % firstNames.length];
  const lastName =
    lastNames[Math.floor(index / firstNames.length) % lastNames.length];

  const username = `credora_user_${String(index + 1).padStart(3, '0')}`;
  const profession = getProfileForIndex(index);

  return {
    id: `credora-seed-user-${String(index + 1).padStart(3, '0')}`,
    name: `${firstName} ${lastName}`,
    username,
    email: `${username}@credora.test`,
    profession,
    city: cities[index % cities.length],
    institution: institutions[index % institutions.length],
    company: companies[index % companies.length],
    avatar: null as string | null,
    bio: profileBios[index % profileBios.length],
  };
};

const main = async () => {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error(
      'Set SEED_ADMIN_PASSWORD to a password of at least 12 characters.',
    );
  }

  console.log('Starting Credora seeder...');

  const mainAccount = await prisma.user.findUnique({
    where: { email: MAIN_USER_EMAIL },
    select: { id: true, name: true, username: true, email: true },
  });

  if (!mainAccount) {
    throw new Error(`Main account ${MAIN_USER_EMAIL} was not found. Aborting.`);
  }

  const untouchedAccount = await prisma.user.findUnique({
    where: { email: UNTOUCHED_USER_EMAIL },
    select: { id: true, username: true, email: true },
  });

  if (!untouchedAccount) {
    throw new Error(
      `Untouched account ${UNTOUCHED_USER_EMAIL} was not found. Aborting.`,
    );
  }

  await prisma.user.update({
    where: { id: mainAccount.id },
    data: { isVerified: true, isActive: true, isEmailVerified: true },
  });

  console.log(`Main account selected: ${mainAccount.email}`);
  console.log(
    `Preserving account "${untouchedAccount.username}" (${untouchedAccount.email}); only demo connection records will reference it.`,
  );

  const skillNames = skillDefinitions.map(([name]) => name);
  const duplicateSkillNames = skillNames.filter(
    (name, index) => skillNames.indexOf(name) !== index,
  );

  if (duplicateSkillNames.length > 0) {
    throw new Error(
      `Duplicate skill names: ${[...new Set(duplicateSkillNames)].join(', ')}`,
    );
  }

  const uniqueSkillDefinitions = [
    ...new Map(
      skillDefinitions.map(([name, slug]) => [slug, [name, slug]]),
    ).values(),
  ];

  const skillRecords: any = [];

  for (const [name, slug] of uniqueSkillDefinitions) {
    const skill = await prisma.skill.upsert({
      where: { slug },
      update: {
        name,
      },
      create: {
        name,
        slug,
      },
    });

    skillRecords.push(skill);
  }

  const skillsBySlug = new Map(
    skillRecords.map((skill) => [skill.slug, skill]),
  );

  const hashedAdminPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: {
      username: ADMIN_USERNAME,
    },
    update: {
      name: 'Credora Demo Admin',
      email: ADMIN_EMAIL,
      password: hashedAdminPassword,
      role: 'ADMIN',
      isEmailVerified: true,
      isActive: true,
      isVerified: true,
    },
    create: {
      id: 'credora-seed-admin',
      name: 'Credora Demo Admin',
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      password: hashedAdminPassword,
      role: 'ADMIN',
      isEmailVerified: true,
      isActive: true,
      isVerified: true,
      verifiedAt: new Date(),
    },
  });

  type DemoUser = {
    id: string;
    name: string;
    username: string;
    email: string;
    profession: (typeof professions)[number];
  };

  const demoUsers: DemoUser[] = [];

  for (let index = 0; index < TOTAL_EMPLOYEES; index++) {
    const data = getMockUser(index);

    const user = await prisma.user.upsert({
      where: {
        username: data.username,
      },
      update: {
        name: data.name,
        email: data.email,
        isEmailVerified: true,
        isActive: true,
        role: 'EMPLOYEE',
      },
      create: {
        id: data.id,
        name: data.name,
        username: data.username,
        email: data.email,
        isEmailVerified: true,
        isActive: true,
        role: 'EMPLOYEE',
      },
    });

    const selectedSkills: any[] = data.profession.skills
      .map((slug) => skillsBySlug.get(slug))
      .filter((skill) => skill !== undefined);

    const skillConnections = selectedSkills.map((skill) => ({
      id: skill.id,
    }));

    const profileData = {
      headline: data.profession.headline,
      profession: data.profession.profession,
      industry: data.profession.industry,
      bio: data.bio,
      city: data.city,
      state: 'Haryana',
      country: 'India',
      isOpenToWork: index % 3 === 0,
      isOpenToCollaborate: index % 4 === 0,
    };

    const profile = await prisma.profile.upsert({
      where: {
        userId: user.id,
      },
      update: {
        ...profileData,
        skills: {
          set: skillConnections,
        },
      },
      create: {
        userId: user.id,
        ...profileData,
        skills: {
          connect: skillConnections,
        },
      },
      select: {
        id: true,
      },
    });

    await prisma.education.deleteMany({
      where: {
        profileId: profile.id,
      },
    });

    await prisma.experience.deleteMany({
      where: {
        profileId: profile.id,
      },
    });

    await prisma.education.createMany({
      data: [
        {
          id: `seed-edu-${index + 1}-1`,
          profileId: profile.id,
          institution: data.institution,
          degree:
            index % 2 === 0
              ? 'Bachelor of Technology'
              : 'Bachelor of Computer Applications',
          fieldOfStudy:
            index % 2 === 0 ? 'Computer Science' : 'Information Technology',
          startDate: new Date('2020-07-01'),
          endDate: new Date('2024-06-30'),
          grade: `${7 + (index % 3) * 0.5} CGPA`,
          description:
            'Focused on core concepts, projects, and practical learning.',
          isCurrentlyStudying: false,
        },
      ],
    });

    await prisma.experience.createMany({
      data: [
        {
          id: `seed-exp-${index + 1}-1`,
          profileId: profile.id,
          company: data.company,
          position: data.profession.profession,
          employmentType: 'FULL_TIME',
          startDate: new Date('2024-07-01'),
          endDate: index % 3 === 0 ? null : new Date('2026-06-30'),
          isCurrentlyWorking: index % 3 === 0,
          location: data.city,
          description:
            'Contributing to product development, collaborating with teammates, and improving technical skills.',
        },
      ],
    });

    demoUsers.push({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      profession: data.profession,
    });

    if ((index + 1) % 25 === 0) {
      console.log(`Seeded ${index + 1}/${TOTAL_EMPLOYEES} employee accounts.`);
    }
  }

  const connectionRows = demoUsers.flatMap((user) => [
    { userOneId: user.id, userTwoId: mainAccount.id },
    { userOneId: user.id, userTwoId: untouchedAccount.id },
  ]);

  await prisma.connection.createMany({
    data: connectionRows,
    skipDuplicates: true,
  });

  const organizationSeeds = [
    {
      name: 'Northstar Technologies',
      slug: 'northstar-technologies',
      supportEmail: 'support@northstar.credora.test',
      description:
        'A product engineering team building dependable software for modern businesses.',
      city: 'Gurugram',
      state: 'Haryana',
      workspaceName: 'Engineering',
      workspaceSlug: 'engineering',
      workspaceDescription:
        'Product engineering, platform development, and technical collaboration.',
    },
    {
      name: 'PixelCraft Studio',
      slug: 'pixelcraft-studio',
      supportEmail: 'support@pixelcraft.credora.test',
      description:
        'A digital product studio focused on thoughtful design and useful experiences.',
      city: 'Bengaluru',
      state: 'Karnataka',
      workspaceName: 'Product & Design',
      workspaceSlug: 'product-design',
      workspaceDescription:
        'Product planning, interface design, and experience development.',
    },
    {
      name: 'Aster Data Labs',
      slug: 'aster-data-labs',
      supportEmail: 'support@asterdata.credora.test',
      description:
        'A fictional data and AI team exploring practical analytics and automation.',
      city: 'Pune',
      state: 'Maharashtra',
      workspaceName: 'AI & Data',
      workspaceSlug: 'ai-data',
      workspaceDescription:
        'Applied AI, data engineering, and analytics initiatives.',
    },
  ];

  const organizationRecords: any = [];

  for (const [index, seed] of organizationSeeds.entries()) {
    const organization = await prisma.organization.upsert({
      where: { slug: seed.slug },
      update: {
        name: seed.name,
        supportEmail: seed.supportEmail,
        description: seed.description,
        city: seed.city,
        state: seed.state,
        country: 'India',
        isActive: true,
      },
      create: {
        name: seed.name,
        slug: seed.slug,
        supportEmail: seed.supportEmail,
        description: seed.description,
        city: seed.city,
        state: seed.state,
        country: 'India',
        isActive: true,
      },
    });

    const workspace = await prisma.workspace.upsert({
      where: {
        organizationId_slug: {
          organizationId: organization.id,
          slug: seed.workspaceSlug,
        },
      },
      update: {
        name: seed.workspaceName,
        description: seed.workspaceDescription,
        status: 'ACTIVE',
      },
      create: {
        organizationId: organization.id,
        name: seed.workspaceName,
        slug: seed.workspaceSlug,
        description: seed.workspaceDescription,
        createdById: mainAccount.id,
        status: 'ACTIVE',
      },
    });

    organizationRecords.push({ organization, workspace, index });
  }

  const organizationMemberRows: any = [];
  const workspaceMemberRows: any = [];

  for (const { organization, workspace, index } of organizationRecords) {
    organizationMemberRows.push({
      userId: mainAccount.id,
      organizationId: organization.id,
      role: index === 0 ? ('OWNER' as const) : ('ADMIN' as const),
      department: 'Engineering',
      designation: 'Full Stack Developer',
      isActive: true,
    });

    workspaceMemberRows.push({
      userId: mainAccount.id,
      workspaceId: workspace.id,
      role: 'ADMIN' as const,
    });

    demoUsers.forEach((user, userIndex) => {
      if (userIndex % organizationRecords.length !== index) return;

      organizationMemberRows.push({
        userId: user.id,
        organizationId: organization.id,
        role: 'MEMBER' as const,
        department: user.profession.profession,
        designation: user.profession.profession,
        isActive: true,
      });

      workspaceMemberRows.push({
        userId: user.id,
        workspaceId: workspace.id,
        role: 'MEMBER' as const,
      });
    });
  }

  await prisma.organizationMember.createMany({
    data: organizationMemberRows,
    skipDuplicates: true,
  });

  await prisma.workspaceMember.createMany({
    data: workspaceMemberRows,
    skipDuplicates: true,
  });

  const primaryOrganization = organizationRecords[0].organization;
  const primaryWorkspace = organizationRecords[0].workspace;

  await prisma.user.update({
    where: { id: mainAccount.id },
    data: {
      selectedOrganizationId: primaryOrganization.id,
      selectedWorkspaceId: primaryWorkspace.id,
    },
  });

  console.log(
    `Created/updated ${organizationRecords.length} demo organizations and workspaces.`,
  );
  console.log(
    `Created ${connectionRows.length} demo connections targeting the main and untouched accounts.`,
  );

  type PostAuthor = {
    id: string;
    name: string;
    profession: (typeof professions)[number];
  };

  const postAuthors: PostAuthor[] = [
    {
      id: mainAccount.id,
      name: mainAccount.name,
      profession: professions[0],
    },
    {
      id: admin.id,
      name: admin.name,
      profession: professions[0],
    },
    ...demoUsers.map((user) => ({
      id: user.id,
      name: user.name,
      profession: user.profession,
    })),
  ];

  const hashtagRecords = await Promise.all(
    hashtags.map((name) =>
      prisma.hashtag.upsert({
        where: {
          slug: name,
        },
        update: {},
        create: {
          name: `#${name}`,
          slug: name,
        },
        select: {
          id: true,
          slug: true,
        },
      }),
    ),
  );

  const postHashtagRows: {
    postId: string;
    hashtagId: string;
  }[] = [];

  for (let index = 0; index < TOTAL_POSTS; index++) {
    const author = postAuthors[index % postAuthors.length];
    const template = postTemplates[index % postTemplates.length];
    const skill =
      author.profession.skills[index % author.profession.skills.length];
    const postId = getDeterministicUuid(`credora-seed-post-${index + 1}`);

    const content = template(author.name, skill);

    const publishedAt = new Date(
      Date.now() - (index % 180) * 24 * 60 * 60 * 1000,
    );

    await prisma.post.upsert({
      where: {
        id: postId,
      },
      update: {
        content,
        authorId: author.id,
        visibility: 'PUBLIC',
        status: 'PUBLISHED',
        publishedAt,
      },
      create: {
        id: postId,
        content,
        authorId: author.id,
        visibility: 'PUBLIC',
        status: 'PUBLISHED',
        publishedAt,
      },
    });

    const firstHashtag = hashtagRecords[index % hashtagRecords.length];
    const secondHashtag = hashtagRecords[(index + 3) % hashtagRecords.length];

    postHashtagRows.push(
      {
        postId,
        hashtagId: firstHashtag.id,
      },
      {
        postId,
        hashtagId: secondHashtag.id,
      },
    );

    if ((index + 1) % 50 === 0) {
      console.log(`Seeded ${index + 1}/${TOTAL_POSTS} posts.`);
    }
  }

  await prisma.postHashtag.createMany({
    data: postHashtagRows,
    skipDuplicates: true,
  });

  console.log('');
  console.log('Credora seeding completed successfully.');
  console.log(`Admin username: ${admin.username}`);
  console.log(`Admin email: ${admin.email}`);
  console.log(`Demo employee accounts: ${demoUsers.length}`);
  console.log(`Posts created or updated: ${TOTAL_POSTS}`);
  console.log(`Skills available: ${skillRecords.length}`);
  console.log(`Hashtags available: ${hashtagRecords.length}`);
  console.log(`Main account: ${mainAccount.email}`);
  console.log(`Untouched account: ${untouchedAccount.email}`);
  console.log(`Demo connections: ${connectionRows.length}`);
  console.log(`Demo organizations: ${organizationRecords.length}`);
};

const runSeeder = async () => {
  try {
    await prisma.$connect();

    const result = await prisma.$queryRaw<
      { current_database: string; server_addr: string | null }[]
    >`SELECT current_database(), inet_server_addr()::text AS server_addr`;

    console.log('Database connection verified:', result);

    await main();
  } catch (error) {
    console.error('Credora seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

void runSeeder();
