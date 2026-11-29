# 部署说明

本项目推荐的第二种部署方式是“应用容器 + PostgreSQL 数据库”。生产环境不再使用本地 SQLite 文件，所有业务数据写入 PostgreSQL。

## 方式一：服务器内置 PostgreSQL 容器

适合单台云服务器试运行或小规模部署。数据库文件会保存在 Docker volume `postgres_data`，不是应用目录下的本地 SQLite。

```bash
cp .env.example .env
```

编辑 `.env`，至少修改：

```env
POSTGRES_PASSWORD="强数据库密码"
DATABASE_URL="postgresql://wgxy:强数据库密码@db:5432/wgxy?schema=public"
APP_BASE_URL="https://你的域名"
SESSION_SECRET="至少32位随机字符串"
ADMIN_INITIAL_PASSWORD="强管理员密码"
```

启动：

```bash
docker compose up -d --build
docker compose logs -f app
```

应用默认监听服务器 `3000` 端口，可在 Nginx、宝塔、1Panel 或云平台网关里反向代理到该端口。

## 方式二：外部或云 PostgreSQL

适合正式发布。数据库由阿里云 RDS、腾讯云 TencentDB、Supabase、Neon 或其他 PostgreSQL 服务托管。

```bash
cp .env.external-db.example .env
```

编辑 `.env`：

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?schema=public&sslmode=require"
APP_BASE_URL="https://你的域名"
SESSION_SECRET="至少32位随机字符串"
ADMIN_INITIAL_PASSWORD="强管理员密码"
```

启动应用容器：

```bash
docker compose -f docker-compose.external-db.yml up -d --build
docker compose -f docker-compose.external-db.yml logs -f app
```

容器启动时会自动执行：

```bash
prisma migrate deploy --schema prisma/postgres/schema.prisma
tsx prisma/seed.ts
next start
```

也就是说，表结构会自动迁移，默认班次和初始管理员会自动写入；`prisma/seed.ts` 是幂等的，重复启动不会重复插入同一批默认班次。

## 发布前检查

```bash
docker compose ps
docker compose logs app --tail=100
```

浏览器访问：

- `https://你的域名/`
- `https://你的域名/admin/login`

初始管理员账号来自 `.env`：

- 用户名：`ADMIN_INITIAL_USERNAME`
- 密码：`ADMIN_INITIAL_PASSWORD`

首次登录后建议立即改强密码，并确认短信配置。如果暂未接入短信供应商，保持 `SMS_PROVIDER="simulated"`，系统会保留通知流程但不会真实发送短信。
