import { getDatabase } from "../database.js";

export async function getUserDirectory({
  search = "",
  role = "all",
  status = "all",
  page = 1,
  pageSize = 10,
} = {}) {
  const sql = getDatabase();

  const query = String(search).trim().slice(0, 200);

  const selectedRole = ["all", "student", "admin"].includes(role)
    ? role
    : "all";

  const selectedStatus = ["all", "active", "banned"].includes(status)
    ? status
    : "all";

  const requestedPage = Math.min(
    1000000,
    Math.max(1, Math.trunc(Number(page) || 1))
  );

  const limit = Math.min(
    100,
    Math.max(1, Math.trunc(Number(pageSize) || 10))
  );

  const rows = await sql`
    WITH filtered AS (
      SELECT id, name, email, role, banned, created_at
      FROM "user"
      WHERE (
        ${query} = ''
        OR strpos(lower(name), lower(${query})) > 0
        OR strpos(lower(email), lower(${query})) > 0
      )
      AND (
        ${selectedRole} = 'all'
        OR role = ${selectedRole}
      )
      AND (
        ${selectedStatus} = 'all'
        OR (
          ${selectedStatus} = 'active'
          AND COALESCE(banned, FALSE) = FALSE
        )
        OR (
          ${selectedStatus} = 'banned'
          AND banned = TRUE
        )
      )
    ),
    counts AS (
      SELECT COUNT(*)::integer AS total
      FROM filtered
    ),
    pagination AS (
      SELECT
        total,
        GREATEST(
          1,
          CEIL(total::numeric / ${limit})::integer
        ) AS total_pages
      FROM counts
    ),
    selected_page AS (
      SELECT
        total,
        total_pages,
        LEAST(${requestedPage}, total_pages) AS page
      FROM pagination
    ),
    page_rows AS (
      SELECT
        id,
        name,
        email,
        role,
        COALESCE(banned, FALSE) AS banned,
        created_at AS "createdAt"
      FROM filtered
      ORDER BY created_at DESC, id ASC
      LIMIT ${limit}
      OFFSET (
        SELECT (page - 1) * ${limit}
        FROM selected_page
      )
    ),
    statistics AS (
      SELECT
        COUNT(*)::integer AS total,
        COUNT(*) FILTER (
          WHERE role = 'student'
        )::integer AS students,
        COUNT(*) FILTER (
          WHERE role = 'admin'
        )::integer AS administrators,
        COUNT(*) FILTER (
          WHERE COALESCE(banned, FALSE) = FALSE
        )::integer AS active,
        COUNT(*) FILTER (
          WHERE banned = TRUE
        )::integer AS banned
      FROM "user"
    )
    SELECT
      (
        SELECT COALESCE(
          jsonb_agg(
            to_jsonb(p)
            ORDER BY p."createdAt" DESC, p.id ASC
          ),
          '[]'::jsonb
        )
        FROM page_rows p
      ) AS users,
      (
        SELECT to_jsonb(s)
        FROM statistics s
      ) AS statistics,
      selected_page.total,
      selected_page.page,
      selected_page.total_pages AS "totalPages"
    FROM selected_page
  `;

  const result = rows[0];

  return {
    users: result.users,
    statistics: result.statistics,
    pagination: {
      page: result.page,
      pageSize: limit,
      total: result.total,
      totalPages: result.totalPages,
    },
  };
}
