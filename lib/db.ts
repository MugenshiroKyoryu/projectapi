import mysql from "mysql2/promise";

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

type QueryArgs = { query: string; values?: any[] };

export async function query<T = any>({ query, values = [] }: QueryArgs): Promise<T> {
  const [rows] = await pool.execute(query, values);
  return rows as T;
}