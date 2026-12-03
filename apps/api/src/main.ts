import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('StockSenseAPI');
  const app = await NestFactory.create(AppModule);

  // Security headers & fingerprinting protection
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Set global API prefix
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  // Dynamic CORS configuration from environment variables
  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('StockSense AI API')
    .setDescription(
      'StockSense AI - Level 1: Indian Stock Market Research Platform API Documentation. Zero-cost backend using local PostgreSQL & Prisma ORM.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT access token with format: Bearer <token>',
        in: 'header',
      },
      'bearer',
    )
    .addTag('Health', 'Service status & database connectivity')
    .addTag('Authentication', 'User registration, login, token refresh and profile')
    .addTag('Stocks', 'NSE/BSE stock catalog, search and benchmark indices')
    .addTag('Watchlists', 'User custom stock watchlists management')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const port = process.env.PORT || 8000;
  await app.listen(port);
  logger.log(`🚀 StockSense AI Backend API is running on http://localhost:${port}/${globalPrefix}`);
  logger.log(`📚 Swagger API Documentation available at http://localhost:${port}/${globalPrefix}/docs`);
}

bootstrap();
