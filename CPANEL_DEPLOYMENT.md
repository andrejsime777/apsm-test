# cPanel Deployment Guide for APS-M (Next.js + PostgreSQL)

This guide walks you through deploying this production-ready Next.js application on any cPanel hosting that supports **Node.js** (via CloudLinux "Setup Node.js App" / Phusion Passenger) and **PostgreSQL**.

---

## 1. Prerequisites in cPanel
1. Access to **Setup Node.js App** (in cPanel under **Software**).
2. Access to **PostgreSQL Databases** (or an external hosted PostgreSQL URL like Supabase / Neon / Aiven / Railway).
3. Access to **File Manager** or **SSH Terminal** in cPanel.

---

## 2. Set Up PostgreSQL Database
1. In cPanel, navigate to **PostgreSQL Databases**.
2. **Create New Database**: e.g., `yourcpanel_apsm`.
3. **Create Database User**: e.g., `yourcpanel_apsm_user` with a secure password.
4. **Add User To Database**: Grant all permissions (`ALL PRIVILEGES`).
5. Your MySQL connection string will look like (cPanel prefixes db/user with your cPanel username):
   ```env
   DATABASE_URL=mysql://yourcpanel_apsm_user:YOUR_PASSWORD@localhost:3306/yourcpanel_apsm
   ```
   > Note: cPanel hosting uses **MySQL**, so this app is configured for MySQL via `mysql2` + Drizzle `dialect: "mysql"`. See `MYSQL_MIGRATION.md` for the full driver/schema details.

---

## 3. Prepare Files for Deployment
1. On your local machine (or CI):
   ```bash
   npm install
   npm run build
   ```
2. Prepare a zip file containing the project:
   - Include: `.next/`, `public/`, `src/`, `uploads/`, `server.js`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `drizzle.config.json`
   - Exclude: `node_modules/` (you will install dependencies directly on the server).
3. Upload and extract the zip file into your desired directory in cPanel (e.g. `/home/username/aps-m` or directly in `/home/username/public_html` depending on your setup).

---

## 4. Configure Node.js in cPanel
1. Open cPanel and click on **Setup Node.js App**.
2. Click **Create Application**.
3. Fill in the fields:
   - **Node.js version**: Select `20.x` or `22.x` (or minimum `18.x`).
   - **Application mode**: `Production`.
   - **Application root**: Path where files were extracted (e.g. `aps-m`).
   - **Application URL**: Your domain or subdomain (e.g. `yourdomain.com`).
   - **Application startup file**: `server.js` (already created in the project root).
4. Click **Create**.

---

## 5. Environment Variables (`.env`)
In your Application Root directory (e.g. `/home/username/aps-m`), create or edit `.env`:
```env
# MySQL on cPanel (db + user are prefixed with your cPanel username)
DATABASE_URL=mysql://yourcpanel_apsm_user:YOUR_PASSWORD@localhost:3306/yourcpanel_apsm
AUTH_SECRET=generate_a_random_32_char_secret_key_here
NODE_ENV=production
PORT=3000
```

---

## 6. Install Dependencies & Push Database Schema
1. In cPanel, click the command displayed at the top of the Node.js App page to enter the virtual environment, or open the **Terminal** in cPanel and run:
   ```bash
   source /home/username/nodevenv/aps-m/20/bin/activate && cd /home/username/aps-m
   ```
2. Install production dependencies:
   ```bash
   npm install --production
   ```
3. Push the database schema:
   ```bash
   npx drizzle-kit push --force
   ```
4. Seed the initial database (if starting fresh):
   ```bash
   npx tsx src/db/seed.ts
   ```

---

## 7. Restart Application
1. Return to **Setup Node.js App** in cPanel.
2. Click the **Restart** button next to your application.
3. Open your domain in the browser — your APS-M site is live!

---

## Important Notes
- **Uploads folder**: The `uploads/` directory stores user-uploaded logos, designs, and catalogs. Ensure permissions for `/home/username/aps-m/uploads/` are writable (`755`).
- **HTTPS/SSL**: Ensure **Let's Encrypt / AutoSSL** is enabled for your domain in cPanel so cookies and NFC web features work securely over HTTPS.
