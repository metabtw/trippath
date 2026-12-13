import 'reflect-metadata'
import { Body, Controller, Delete, Get, Inject, Module, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common'
import { APP_GUARD, NestFactory, HttpAdapterHost, Reflector } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags, DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { SkipThrottle, ThrottlerGuard, ThrottlerModule, getOptionsToken, getStorageToken } from '@nestjs/throttler'
import { destinationKey, draftSchema, listSchema, profileSchema, routeLocale, usernameKey } from '@trippath/validation'
import { z } from 'zod'
import { AuthGuard, UserId } from './auth.js'
import { Database } from './database.js'
import { DatabaseErrors } from './database-errors.js'
import { parse, tripId } from './input.js'
import { Trips } from './trips.js'

@ApiTags('Public routes')
@Controller()
class PublicController {
  constructor(@Inject(Trips) private readonly trips: Trips) {}

  @SkipThrottle()
  @Get('health') health() { return { status: 'ok' } }

  @Get('trips')
  @ApiQuery({ name: 'locale', required: false, enum: ['en', 'tr'] })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'experience', required: false, enum: ['planned', 'in_progress', 'completed'] })
  @ApiQuery({ name: 'cursor', required: false })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  list(@Query() query: unknown) { return this.trips.list(parse(listSchema, query)) }

  @Get('profiles/by-username/:username')
  publicProfile(@Param('username') username: string) {
    return this.trips.publicProfile(parse(usernameKey, username))
  }

  @Get('destinations')
  destinations() { return this.trips.destinations() }

  @Get('destinations/:country')
  country(@Param('country') country: string) { return this.trips.destination(parse(destinationKey, country)) }

  @Get('destinations/:country/:city')
  city(@Param('country') country: string, @Param('city') city: string) {
    return this.trips.destination(parse(destinationKey, country), parse(destinationKey, city))
  }

  @Get('trips/:slug')
  @ApiOperation({ summary: 'Read a public published route with public stops and expenses only' })
  @ApiQuery({ name: 'locale', required: false, enum: ['en', 'tr'] })
  detail(@Param('slug') slug: string, @Query('locale') locale: unknown) {
    return this.trips.publicTrip(tripId(slug), parse(routeLocale, locale))
  }
}

@ApiTags('Personal routes')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
class PersonalController {
  constructor(@Inject(Trips) private readonly trips: Trips) {}

  @Get('profiles/me')
  profile(@UserId() user: string) { return this.trips.getProfile(user) }

  @Put('profiles/me')
  updateProfile(@UserId() user: string, @Body() body: unknown) {
    return this.trips.updateProfile(user, parse(profileSchema, body))
  }

  @Get('me/trips')
  own(@UserId() user: string) { return this.trips.myTrips(user) }

  @Post('me/trips')
  create(@UserId() user: string) { return this.trips.draft(user) }

  @Get('me/trips/:id')
  draft(@UserId() user: string, @Param('id') id: string) { return this.trips.ownTrip(user, tripId(id)) }

  @Put('me/trips/:id')
  update(@UserId() user: string, @Param('id') id: string, @Body() body: unknown) {
    return this.trips.saveDraft(user, tripId(id), parse(draftSchema, body))
  }

  @Post('me/trips/:id/publish')
  publish(@UserId() user: string, @Param('id') id: string, @Body() body: unknown) {
    return this.trips.publish(user, tripId(id), parse(z.object({ version: z.number().int().nonnegative() }), body).version)
  }

  @Post('me/trips/:id/unpublish')
  unpublish(@UserId() user: string, @Param('id') id: string) { return this.trips.unpublish(user, tripId(id)) }

  @Delete('me/trips/:id')
  delete(@UserId() user: string, @Param('id') id: string) { return this.trips.delete(user, tripId(id)) }

  @Get('me/trips/:id/progress')
  progress(@UserId() user: string, @Param('id') id: string) { return this.trips.travelProgress(user, tripId(id)) }

  @Patch('me/trips/:id/progress')
  visit(@UserId() user: string, @Param('id') id: string, @Body() input: unknown) {
    const body = parse(z.object({ stopId: z.uuid(), status: z.enum(['pending', 'visited', 'skipped']) }), input)
    return this.trips.updateVisit(user, tripId(id), body.stopId, body.status)
  }

  @Post('me/trips/:id/days/:dayId/complete')
  finishDay(@UserId() user: string, @Param('id') id: string, @Param('dayId') dayId: string) {
    return this.trips.completeDay(user, tripId(id), tripId(dayId))
  }

  @Post('me/trips/:id/complete')
  finishTrip(@UserId() user: string, @Param('id') id: string) { return this.trips.completeTrip(user, tripId(id)) }

  @Post('trips/:id/remix')
  remix(@UserId() user: string, @Param('id') id: string, @Query('locale') locale: unknown) {
    return this.trips.remix(user, tripId(id), parse(routeLocale, locale))
  }

  @Get('me/saved')
  saved(@UserId() user: string, @Query() query: unknown) { return this.trips.list(parse(listSchema, query), user) }

  @Get('me/saved/:id')
  checkSaved(@UserId() user: string, @Param('id') id: string) { return this.trips.isSaved(user, tripId(id)) }

  @Put('me/saved/:id')
  save(@UserId() user: string, @Param('id') id: string) { return this.trips.setSaved(user, tripId(id), true) }

  @Delete('me/saved/:id')
  unsave(@UserId() user: string, @Param('id') id: string) { return this.trips.setSaved(user, tripId(id), false) }
}

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])],
  controllers: [PublicController, PersonalController],
  providers: [Database, Trips, AuthGuard, {
    provide: APP_GUARD,
    useFactory: (...parameters: ConstructorParameters<typeof ThrottlerGuard>) => new ThrottlerGuard(...parameters),
    inject: [getOptionsToken(), getStorageToken(), Reflector],
  }],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false })
  app.useBodyParser('json', { limit: '512kb' })
  app.setGlobalPrefix('api/v1')
  app.useGlobalFilters(new DatabaseErrors(app.get(HttpAdapterHost)))
  app.enableShutdownHooks()
  const options = new DocumentBuilder().setTitle('TripPath API').setVersion('1').addBearerAuth().build()
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, options))
  await app.listen(Number(process.env.API_PORT ?? '4000'), process.env.API_HOST ?? '127.0.0.1')
}

void bootstrap()
