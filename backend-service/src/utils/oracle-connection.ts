import oracledb from "oracledb";
import { Config } from "../core/Config";
import fs from "fs";

const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export class OracleDbService {
    private static pool: oracledb.Pool | null = null;

    /**
     * Initialize the Oracle connection pool.
     */
    public static async initialize(): Promise<void> {
        if (this.pool) return; // Avoid re-initializing if already initialized

        try {
            this.pool = await oracledb.createPool({
                user: APP_CONFIG.oracle.dbUser || "system",
                password: APP_CONFIG.oracle.dbPassword || "oracle",
                connectString: APP_CONFIG.oracle.connectionString || "localhost:1521/orcl",
                poolMin: 5, // Minimum number of connections
                poolMax: 20, // Maximum number of connections
                poolIncrement: 2, // Connection increment when needed
            });
            console.log("Connected to Oracle Database (Pool created)");
        } catch (error) {
            console.error("Error creating Oracle connection pool:", error);
            throw error;
        }
    }

    /**
     * Get a connection from the pool.
     */
    public static async getConnection(): Promise<oracledb.Connection> {
        if (!this.pool) {
            throw new Error("Oracle connection pool is not initialized.");
        }
        return this.pool.getConnection();
    }

    /**
     * Close the connection pool.
     */
    public static async closePool(): Promise<void> {
        if (this.pool) {
            await this.pool.close(10); // Wait up to 10 seconds for connections to close
            this.pool = null;
            console.log("Oracle connection pool closed.");
        }
    }
}
