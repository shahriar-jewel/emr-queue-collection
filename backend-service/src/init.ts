import { DataSource } from "typeorm";
import { Config } from "./core/Config";
import fs from "fs";
import { UserModel } from "./modules/user/models/user.model";
const APP_CONFIG: Config = new Config(JSON.parse(fs.readFileSync("config.json").toString()));

export const AppDataSource = new DataSource({
    type: "postgres",
    host: APP_CONFIG.postgres.dbHost || 'localhost',
    port: Number(APP_CONFIG.postgres.dbPort) || 5432,
    username: APP_CONFIG.postgres.dbUser || 'postgres',
    password: APP_CONFIG.postgres.dbPassword || 'secret',
    database: APP_CONFIG.postgres.dbName || 'hospital_queue_system',
    entities: [UserModel],
    synchronize: true,
    logging: false,
});

export const initializeDatabase = async (): Promise<void> => {
    const maxRetries = 5; // Maximum number of retries
    let retries = 0;

    while (retries < maxRetries) {
        try {
            await AppDataSource.initialize();
            console.log('Connected to PostgreSQL with TypeORM');
            return; // Exit the function if successful
        } catch (error) {
            console.error('PostgreSQL connection error. Please make sure PostgreSQL is running:', error);
            retries += 1; // Increment the retry count
            console.log(`Retrying to connect... (${retries}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds before retrying
        }
    }

    console.error('Max retries reached. Could not connect to PostgreSQL.');
    process.exit(1); // Exit the process if the database connection fails after retries
};
