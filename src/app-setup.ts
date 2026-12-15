import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

// Everything that shapes how the app answers a request. main.ts and the e2e
// tests both call it, so the tests check the app that really runs.
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({ origin: getAllowedOrigins(app.get(ConfigService)) });

  const options = new DocumentBuilder()
    .setTitle('My Store API')
    .setDescription('The API of the My Store shop')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, options);
  SwaggerModule.setup('api', app, document);
}

// CORS_ORIGIN holds one or more origins separated by commas. Without any, no
// storefront could call the API, so the app must not start.
function getAllowedOrigins(config: ConfigService): string[] {
  const origins = (config.get<string>('CORS_ORIGIN') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
  if (origins.length === 0) {
    throw new Error(
      'CORS_ORIGIN is not set. Set it to the origin of the storefront, or to several separated by commas.',
    );
  }
  return origins;
}
