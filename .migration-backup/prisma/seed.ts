import bcrypt from "bcryptjs";
import { PrismaClient, type PrismaClient as PrismaClientType } from "@prisma/client";
import { getEnv } from "../src/lib/env";

const seedClasses = [
  ["思想教育", "文化和旅游行业理想信念教育培训班"],
  ["思想教育", "新时代文旅干部党性教育培训班"],
  ["思想教育", "文旅系统廉政教育与作风建设培训班"],
  ["专题培训", "文旅融合高质量发展专题培训班"],
  ["专题培训", "公共文化服务创新专题培训班"],
  ["专题培训", "文化遗产保护利用专题培训班"],
  ["专题培训", "乡村旅游与农文旅融合专题培训班"],
  ["岗位培训", "文旅行政管理岗位能力提升班"],
  ["岗位培训", "景区运营管理岗位培训班"],
  ["岗位培训", "旅游市场监管与执法实务班"],
  ["岗位培训", "文旅宣传推广岗位培训班"],
  ["业务培训", "智慧文旅与数字化应用培训班"],
  ["业务培训", "文旅项目策划与品牌建设培训班"],
  ["业务培训", "文化产业园区运营管理培训班"],
  ["业务培训", "大型活动组织与安全管理培训班"],
  ["综合培训", "文旅干部综合素养提升班"],
  ["综合培训", "青年文旅人才创新能力提升班"],
] as const;

export async function seedDatabase(prisma: PrismaClientType) {
  const env = getEnv();

  for (const [category, name] of seedClasses) {
    await prisma.trainingClass.upsert({
      where: { id: nameToId(name) },
      update: {},
      create: {
        id: nameToId(name),
        name,
        category,
        theme: `${category}主题培训`,
        targetAudience:
          "文化和旅游行业干部、企事业单位人员、高校及研究机构相关人员",
        description:
          "围绕文旅行业重点工作设置课程，帮助学员提升政策理解、业务能力和实践水平。",
        courseDirection: "政策解读、案例研讨、专题授课、交流分享",
        minOpenCount: 40,
        maxFormalCount: 40,
        waitlistEnabled: true,
        status: "PUBLISHED",
        contactName: env.schoolContactName,
        contactPhone: env.schoolContactPhone,
      },
    });
  }

  await prisma.adminUser.upsert({
    where: { username: env.adminInitialUsername },
    update: {},
    create: {
      username: env.adminInitialUsername,
      passwordHash: await bcrypt.hash(env.adminInitialPassword, 12),
      role: "SUPER_ADMIN",
      displayName: "超级管理员",
      enabled: true,
    },
  });
}

function nameToId(name: string) {
  return `class-${Buffer.from(name).toString("hex").slice(0, 24)}`;
}

if (require.main === module) {
  process.env.DATABASE_URL ??= getEnv().databaseUrl;
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
