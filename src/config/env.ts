import * as dotenv from 'dotenv';
import Joi from 'joi';

dotenv.config();

const envSchema = Joi.object({
    NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
    PORT: Joi.number().port().default(3000),
    DB_HOST: Joi.string().required(),
    DB_PORT: Joi.number().port().default(3306),
    DB_USERNAME: Joi.string().required(),
    DB_PASSWORD: Joi.string().allow('').required(),
    DB_DATABASE: Joi.string().required(),
    DB_SSL: Joi.boolean().default(false),
    JWT_SECRET: Joi.string().min(32).required(),
    JWT_EXPIRES_IN: Joi.string().default('24h'),
    FRONTEND_URL: Joi.string().uri().required(),
    BREVO_API_KEY: Joi.string().allow('').default(''),
    // SMTP settings are only required when BREVO_API_KEY is not set
    SMTP_HOST: Joi.when('BREVO_API_KEY', { is: Joi.string().min(1).required(), then: Joi.string().allow('').default(''), otherwise: Joi.string().required() }),
    SMTP_PORT: Joi.number().port().default(587),
    SMTP_USER: Joi.when('BREVO_API_KEY', { is: Joi.string().min(1).required(), then: Joi.string().allow('').default(''), otherwise: Joi.string().required() }),
    SMTP_PASS: Joi.string().allow('').default(''),
    EMAIL_FROM: Joi.string().email().required(),
    OPENAI_API_KEY: Joi.string().allow('').default(''),
    OPENAI_MODEL: Joi.string().default('gpt-4o-mini'),
}).unknown(true);

const { value: env, error } = envSchema.prefs({ errors: { label: 'key' } }).validate(process.env);

if (error) {
    throw new Error(`Environment validation error: ${error.message}`);
}

export const config = {
    nodeEnv: env.NODE_ENV as string,
    port: env.PORT as number,
    isDev: env.NODE_ENV !== 'production',
    isProd: env.NODE_ENV === 'production',
    frontendUrl: (env.FRONTEND_URL as string).replace(/\/$/, ''),
    db: {
        host: env.DB_HOST as string,
        port: env.DB_PORT as number,
        username: env.DB_USERNAME as string,
        password: env.DB_PASSWORD as string,
        database: env.DB_DATABASE as string,
        ssl: env.DB_SSL as boolean,
    },
    jwt: {
        secret: env.JWT_SECRET as string,
        expiresIn: env.JWT_EXPIRES_IN as string,
    },
    email: {
        host: env.SMTP_HOST as string,
        port: env.SMTP_PORT as number,
        user: env.SMTP_USER as string,
        pass: env.SMTP_PASS as string,
        brevoApiKey: env.BREVO_API_KEY as string,
        from: env.EMAIL_FROM as string,
    },
    ai: {
        openAiApiKey: env.OPENAI_API_KEY as string,
        openAiModel: env.OPENAI_MODEL as string,
    },
};