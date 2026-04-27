import { IUserToken } from "./IUserProvider";

export interface SMTPConf {
    from: string;
    host: string,
    port: number,
    secure: boolean,
    auth: {
      user: string,
      pass: string,
    }
}

export interface PostgresConf {
    dbUser: string,
    dbHost: string,
    dbName: string,
    dbPassword: string,
    dbPort: number,
}

export interface OracleConf {
    dbUser: string,
    dbPassword: string,
    connectionString: string,
}

export interface LoginParam {
    applicationId: number,
    token: string,
    apiBaseUrl: string
}

export class Config {
    public port: number;
    public mongoUrl: string;
    public postgres: PostgresConf;
    public oracle: OracleConf;
    public cookieSecret: string;
    public sessionSecret: string;
    public authSecret: string;
    public authSalt: string;
    public smtp: SMTPConf;
    public login: LoginParam;
    public smsApiBaseUrl: string;
    public smsApiKey: string;
    public registrationApiBaseUrl: string;
    public registrationApiToken: string;
    public backendServiceBaseUrl: string;
    public frontendServiceBaseUrl: string;

    /**
     * Create a config object based on the configuration file
     * @param obj deserialized config object
     */
    public constructor(obj: any) {
        const keys = Object.keys(obj);
        const confObj = (this as object);
        // Copy properties from the object
        Object.defineProperties(this, Object.getOwnPropertyDescriptors(obj));
        return this.verify();
    }

    /**
     * Verify config and set default values
     */
    private verify(): Config {
        if(!this.port) this.port = 3000;
        return this;
    }
}